package com.foodflow.service;

import com.foodflow.dto.OrderDtos;
import com.foodflow.entity.*;
import com.foodflow.enums.OrderStatus;
import com.foodflow.enums.PaymentStatus;
import com.foodflow.enums.RestaurantStatus;
import com.foodflow.exception.BadRequestException;
import com.foodflow.exception.ForbiddenException;
import com.foodflow.exception.ResourceNotFoundException;
import com.foodflow.mapper.EntityMapper;
import com.foodflow.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final CartRepository cartRepository;
    private final AddressRepository addressRepository;
    private final UserRepository userRepository;
    private final PaymentRepository paymentRepository;
    private final OrderStatusHistoryRepository historyRepository;
    private final EntityMapper mapper;
    private final BigDecimal taxRate;

    public OrderService(OrderRepository orderRepository,
                        CartRepository cartRepository,
                        AddressRepository addressRepository,
                        UserRepository userRepository,
                        PaymentRepository paymentRepository,
                        OrderStatusHistoryRepository historyRepository,
                        EntityMapper mapper,
                        @Value("${app.order.tax-rate}") BigDecimal taxRate) {
        this.orderRepository = orderRepository;
        this.cartRepository = cartRepository;
        this.addressRepository = addressRepository;
        this.userRepository = userRepository;
        this.paymentRepository = paymentRepository;
        this.historyRepository = historyRepository;
        this.mapper = mapper;
        this.taxRate = taxRate;
    }

    /**
     * Creates an order from the customer's persisted cart inside a single transaction.
     * Prices are snapshotted on order items so future menu changes do not affect history.
     */
    @Transactional
    public OrderDtos.OrderResponse placeOrder(Long userId, OrderDtos.PlaceOrderRequest req) {
        User customer = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        Cart cart = cartRepository.findByCustomerId(userId)
                .filter(c -> !c.getItems().isEmpty())
                .orElseThrow(() -> new BadRequestException("Your cart is empty."));

        Restaurant restaurant = cart.getRestaurant();
        if (restaurant == null) {
            throw new BadRequestException("Your cart is empty.");
        }
        if (restaurant.getStatus() != RestaurantStatus.APPROVED) {
            throw new BadRequestException("This restaurant is not accepting orders right now.");
        }

        String deliveryAddress = resolveDeliveryAddress(customer, req);

        Order order = new Order();
        order.setCustomer(customer);
        order.setRestaurant(restaurant);
        order.setStatus(OrderStatus.PENDING);
        order.setContactName(req.contactName().trim());
        order.setContactPhone(req.contactPhone().trim());
        order.setPaymentMethod(req.paymentMethod());
        order.setPaymentStatus(PaymentStatus.PENDING);
        order.setDeliveryAddress(deliveryAddress);

        BigDecimal subtotal = BigDecimal.ZERO;
        for (CartItem ci : cart.getItems()) {
            FoodItem food = ci.getFoodItem();
            if (!food.isAvailable()) {
                throw new BadRequestException("\"" + food.getName()
                        + "\" is currently unavailable. Please remove it from your cart.");
            }
            if (!food.getRestaurant().getId().equals(restaurant.getId())) {
                throw new BadRequestException("Your cart contains items from multiple restaurants.");
            }
            if (ci.getQuantity() < 1) {
                throw new BadRequestException("Invalid quantity in cart.");
            }

            BigDecimal lineTotal = food.getPrice()
                    .multiply(BigDecimal.valueOf(ci.getQuantity()))
                    .setScale(2, RoundingMode.HALF_UP);

            OrderItem item = new OrderItem();
            item.setFoodItem(food);
            item.setFoodName(food.getName());
            item.setUnitPrice(food.getPrice().setScale(2, RoundingMode.HALF_UP));
            item.setQuantity(ci.getQuantity());
            item.setLineTotal(lineTotal);
            order.addItem(item);

            subtotal = subtotal.add(lineTotal);
        }

        subtotal = subtotal.setScale(2, RoundingMode.HALF_UP);
        BigDecimal deliveryFee = restaurant.getDeliveryFee().setScale(2, RoundingMode.HALF_UP);
        BigDecimal tax = subtotal.multiply(taxRate).setScale(2, RoundingMode.HALF_UP);
        BigDecimal total = subtotal.add(deliveryFee).add(tax).setScale(2, RoundingMode.HALF_UP);

        order.setSubtotal(subtotal);
        order.setDeliveryFee(deliveryFee);
        order.setTax(tax);
        order.setTotalAmount(total);

        orderRepository.save(order);

        // Payment record: ONLINE payments stay PENDING until a real provider confirms them.
        Payment payment = new Payment();
        payment.setOrder(order);
        payment.setAmount(total);
        payment.setMethod(req.paymentMethod());
        payment.setStatus(PaymentStatus.PENDING);
        payment.setTransactionRef(null);
        paymentRepository.save(payment);

        OrderStatusHistory history = addHistory(order, OrderStatus.PENDING, "Order placed by customer", customer);

        // Clear the persisted cart
        cart.getItems().clear();
        cart.setRestaurant(null);
        cartRepository.save(cart);

        return mapper.toOrderResponse(order, List.of(history));
    }

    @Transactional(readOnly = true)
    public List<OrderDtos.OrderResponse> getMyOrders(Long userId) {
        return orderRepository.findByCustomerIdOrderByOrderDateDesc(userId).stream()
                .map(o -> mapper.toOrderResponse(o, historyRepository.findByOrderIdOrderByChangedAtAscIdAsc(o.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public OrderDtos.OrderResponse getMyOrder(Long userId, Long orderId) {
        Order order = orderRepository.findDetailedById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found."));
        if (!order.getCustomer().getId().equals(userId)) {
            throw new ForbiddenException("You do not have access to this order.");
        }
        return mapper.toOrderResponse(order, historyRepository.findByOrderIdOrderByChangedAtAscIdAsc(orderId));
    }

    @Transactional
    public OrderDtos.OrderResponse cancelOrder(Long userId, Long orderId, OrderDtos.CancelOrderRequest req) {
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found."));
        if (!order.getCustomer().getId().equals(userId)) {
            throw new ForbiddenException("You do not have access to this order.");
        }
        if (order.getStatus() != OrderStatus.PENDING && order.getStatus() != OrderStatus.CONFIRMED) {
            throw new BadRequestException("This order can no longer be cancelled (current status: "
                    + order.getStatus() + ").");
        }

        order.setStatus(OrderStatus.CANCELLED);
        order.setCancellationReason(req.reason().trim());
        if (order.getPaymentStatus() == PaymentStatus.PAID) {
            order.setPaymentStatus(PaymentStatus.REFUNDED);
        }
        User customer = order.getCustomer();
        addHistory(order, OrderStatus.CANCELLED, "Cancelled by customer: " + req.reason().trim(), customer);
        orderRepository.save(order);

        return mapper.toOrderResponse(order, historyRepository.findByOrderIdOrderByChangedAtAscIdAsc(orderId));
    }

    /**
     * Central status transition helper used by restaurant, delivery and admin workflows.
     * Caller must be inside a transaction with the order managed.
     */
    public OrderStatusHistory changeStatus(Order order, OrderStatus next, String note, User changedBy) {
        if (!order.getStatus().canTransitionTo(next)) {
            throw new BadRequestException("Invalid status transition from " + order.getStatus() + " to " + next + ".");
        }
        order.setStatus(next);
        return addHistory(order, next, note, changedBy);
    }

    public OrderStatusHistory addHistory(Order order, OrderStatus status, String note, User changedBy) {
        OrderStatusHistory history = new OrderStatusHistory();
        history.setOrder(order);
        history.setStatus(status);
        history.setNote(note);
        history.setChangedBy(changedBy);
        return historyRepository.save(history);
    }

    public OrderDtos.OrderResponse toResponse(Order order) {
        return mapper.toOrderResponse(order, historyRepository.findByOrderIdOrderByChangedAtAscIdAsc(order.getId()));
    }

    private String resolveDeliveryAddress(User customer, OrderDtos.PlaceOrderRequest req) {
        if (req.addressId() != null) {
            Address address = addressRepository.findByIdAndUserId(req.addressId(), customer.getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Delivery address not found."));
            return formatAddress(address);
        }
        if (req.newAddress() != null) {
            OrderDtos.NewAddressInput n = req.newAddress();
            Address address = new Address();
            address.setUser(customer);
            address.setLabel(n.label() != null && !n.label().isBlank() ? n.label().trim() : "Home");
            address.setAddressLine(n.address().trim());
            address.setCity(n.city().trim());
            address.setPincode(n.pincode() != null ? n.pincode().trim() : null);
            address.setPhone(n.phone() != null ? n.phone().trim() : null);

            boolean firstAddress = addressRepository.findByUserIdOrderByDefaultAddressDescIdAsc(customer.getId()).isEmpty();
            address.setDefaultAddress(firstAddress);
            addressRepository.save(address);
            return formatAddress(address);
        }
        throw new BadRequestException("Please select or enter a delivery address.");
    }

    private String formatAddress(Address a) {
        StringBuilder sb = new StringBuilder(a.getAddressLine()).append(", ").append(a.getCity());
        if (a.getPincode() != null && !a.getPincode().isBlank()) {
            sb.append(" - ").append(a.getPincode());
        }
        return sb.toString();
    }
}