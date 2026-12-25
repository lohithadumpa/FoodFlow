package com.foodflow.service;

import com.foodflow.dto.DeliveryDtos;
import com.foodflow.dto.OrderDtos;
import com.foodflow.entity.DeliveryAssignment;
import com.foodflow.entity.Order;
import com.foodflow.entity.Payment;
import com.foodflow.entity.User;
import com.foodflow.enums.AssignmentStatus;
import com.foodflow.enums.OrderStatus;
import com.foodflow.enums.PaymentMethod;
import com.foodflow.enums.PaymentStatus;
import com.foodflow.enums.RestaurantStatus;
import com.foodflow.exception.BadRequestException;
import com.foodflow.exception.ConflictException;
import com.foodflow.exception.ForbiddenException;
import com.foodflow.exception.ResourceNotFoundException;
import com.foodflow.repository.DeliveryAssignmentRepository;
import com.foodflow.repository.OrderRepository;
import com.foodflow.repository.PaymentRepository;
import com.foodflow.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class DeliveryService {

    private final OrderRepository orderRepository;
    private final DeliveryAssignmentRepository assignmentRepository;
    private final PaymentRepository paymentRepository;
    private final UserRepository userRepository;
    private final OrderService orderService;
    private final BigDecimal earningPerDelivery;

    public DeliveryService(OrderRepository orderRepository,
                           DeliveryAssignmentRepository assignmentRepository,
                           PaymentRepository paymentRepository,
                           UserRepository userRepository,
                           OrderService orderService,
                           @Value("${app.delivery.earning-per-delivery}") BigDecimal earningPerDelivery) {
        this.orderRepository = orderRepository;
        this.assignmentRepository = assignmentRepository;
        this.paymentRepository = paymentRepository;
        this.userRepository = userRepository;
        this.orderService = orderService;
        this.earningPerDelivery = earningPerDelivery;
    }

    @Transactional(readOnly = true)
    public DeliveryDtos.DeliveryDashboardResponse dashboard(Long partnerId) {
        List<Order> available = orderRepository
                .findByStatusAndDeliveryPartnerIsNullOrderByOrderDateAsc(OrderStatus.READY_FOR_PICKUP)
                .stream()
                .filter(o -> o.getRestaurant().getStatus() == RestaurantStatus.APPROVED)
                .filter(o -> !assignmentRepository.existsByOrderId(o.getId()))
                .toList();

        List<Order> active = orderRepository.findByDeliveryPartnerIdAndStatusInOrderByOrderDateDesc(
                partnerId,
                List.of(OrderStatus.ASSIGNED_TO_DELIVERY, OrderStatus.PICKED_UP, OrderStatus.OUT_FOR_DELIVERY));

        List<Order> history = orderRepository
                .findByDeliveryPartnerIdAndStatusOrderByOrderDateDesc(partnerId, OrderStatus.DELIVERED);

        BigDecimal earnings = earningPerDelivery
                .multiply(BigDecimal.valueOf(history.size()))
                .setScale(2, RoundingMode.HALF_UP);

        return new DeliveryDtos.DeliveryDashboardResponse(
                available.size(),
                active.size(),
                history.size(),
                earnings,
                earningPerDelivery,
                available.stream().map(orderService::toResponse).toList(),
                active.stream().map(orderService::toResponse).toList(),
                history.stream().map(orderService::toResponse).toList());
    }

    @Transactional
    public OrderDtos.OrderResponse acceptOrder(Long partnerId, Long orderId) {
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found."));

        if (order.getStatus() != OrderStatus.READY_FOR_PICKUP) {
            throw new BadRequestException("This order is not available for delivery right now (status: " + order.getStatus() + ").");
        }
        if (order.getDeliveryPartner() != null || assignmentRepository.existsByOrderId(orderId)) {
            throw new ConflictException("This delivery has already been assigned to a delivery partner.");
        }
        if (order.getRestaurant().getStatus() != RestaurantStatus.APPROVED) {
            throw new BadRequestException("This restaurant is not active.");
        }

        User partner = userRepository.findById(partnerId)
                .orElseThrow(() -> new ResourceNotFoundException("Delivery partner not found."));

        order.setDeliveryPartner(partner);
        orderService.changeStatus(order, OrderStatus.ASSIGNED_TO_DELIVERY,
                "Delivery partner " + partner.getName() + " accepted the delivery", partner);

        DeliveryAssignment assignment = new DeliveryAssignment();
        assignment.setOrder(order);
        assignment.setDeliveryPartner(partner);
        assignment.setStatus(AssignmentStatus.ASSIGNED);
        assignment.setAssignedAt(LocalDateTime.now());
        assignmentRepository.save(assignment);

        orderRepository.save(order);
        return orderService.toResponse(order);
    }

    @Transactional
    public OrderDtos.OrderResponse updateOrderStatus(Long partnerId, Long orderId, OrderDtos.UpdateOrderStatusRequest req) {
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found."));

        DeliveryAssignment assignment = assignmentRepository.findByOrderId(orderId)
                .orElseThrow(() -> new ForbiddenException("You are not assigned to this delivery."));
        if (!assignment.getDeliveryPartner().getId().equals(partnerId)) {
            throw new ForbiddenException("You are not assigned to this delivery.");
        }

        OrderStatus target = req.status();
        if (target != OrderStatus.PICKED_UP && target != OrderStatus.OUT_FOR_DELIVERY && target != OrderStatus.DELIVERED) {
            throw new BadRequestException("Delivery partners can only mark orders as PICKED_UP, OUT_FOR_DELIVERY or DELIVERED.");
        }

        String defaultNote = switch (target) {
            case PICKED_UP -> "Order picked up from restaurant";
            case OUT_FOR_DELIVERY -> "Order is out for delivery";
            default -> "Order delivered to customer";
        };
        String note = req.note() != null && !req.note().isBlank() ? req.note().trim() : defaultNote;

        User partner = userRepository.findById(partnerId)
                .orElseThrow(() -> new ResourceNotFoundException("Delivery partner not found."));

        // Throws 400 for invalid lifecycle transitions.
        orderService.changeStatus(order, target, note, partner);

        LocalDateTime now = LocalDateTime.now();
        switch (target) {
            case PICKED_UP -> {
                assignment.setStatus(AssignmentStatus.PICKED_UP);
                assignment.setPickedUpAt(now);
            }
            case OUT_FOR_DELIVERY -> {
                assignment.setStatus(AssignmentStatus.OUT_FOR_DELIVERY);
                assignment.setOutForDeliveryAt(now);
            }
            case DELIVERED -> {
                assignment.setStatus(AssignmentStatus.DELIVERED);
                assignment.setDeliveredAt(now);
                // Cash collected on delivery. Online payments remain PENDING until a provider confirms them.
                if (order.getPaymentMethod() == PaymentMethod.COD) {
                    order.setPaymentStatus(PaymentStatus.PAID);
                    Payment payment = paymentRepository.findByOrderId(orderId).orElse(null);
                    if (payment != null) {
                        payment.setStatus(PaymentStatus.PAID);
                        payment.setTransactionRef("COD-COLLECTED");
                        paymentRepository.save(payment);
                    }
                }
            }
            default -> {
                // unreachable because target is validated above
            }
        }

        assignmentRepository.save(assignment);
        orderRepository.save(order);
        return orderService.toResponse(order);
    }
}
