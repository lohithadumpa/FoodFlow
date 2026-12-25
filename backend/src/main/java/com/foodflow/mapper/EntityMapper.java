package com.foodflow.mapper;

import com.foodflow.dto.OrderDtos;
import com.foodflow.dto.RestaurantDtos;
import com.foodflow.dto.UserDtos;
import com.foodflow.entity.*;
import com.foodflow.enums.OrderStatus;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Maps JPA entities to API DTOs. Must be called inside an active transaction
 * (lazy relationships are accessed).
 */
@Component
public class EntityMapper {

    public UserDtos.UserResponse toUserResponse(User user) {
        return new UserDtos.UserResponse(
                user.getId(), user.getName(), user.getEmail(), user.getPhone(),
                user.getRole(), user.isActive(), user.getCreatedAt());
    }

    public UserDtos.AddressResponse toAddressResponse(Address address) {
        return new UserDtos.AddressResponse(
                address.getId(), address.getLabel(), address.getAddressLine(),
                address.getCity(), address.getPincode(), address.getPhone(), address.isDefaultAddress());
    }

    public RestaurantDtos.RestaurantSummary toRestaurantSummary(Restaurant r) {
        return new RestaurantDtos.RestaurantSummary(
                r.getId(),
                r.getName(),
                r.getDescription(),
                r.getCuisine(),
                r.getCategory() != null ? r.getCategory().getName() : null,
                r.getImageUrl(),
                r.getAddress(),
                r.getCity(),
                r.getPhone(),
                r.getDeliveryFee(),
                r.getDeliveryTimeMinutes(),
                r.getAvgRating(),
                r.getStatus(),
                r.getRejectionReason()
        );
    }

    public RestaurantDtos.FoodItemResponse toFoodItemResponse(FoodItem f) {
        return new RestaurantDtos.FoodItemResponse(
                f.getId(),
                f.getRestaurant().getId(),
                f.getRestaurant().getName(),
                f.getName(),
                f.getDescription(),
                f.getPrice(),
                f.getCategory().getName(),
                f.getImageUrl(),
                f.isAvailable()
        );
    }

    public RestaurantDtos.CategoryResponse toCategoryResponse(FoodCategory c) {
        return new RestaurantDtos.CategoryResponse(c.getId(), c.getName());
    }

    public RestaurantDtos.CategoryResponse toCategoryResponse(RestaurantCategory c) {
        return new RestaurantDtos.CategoryResponse(c.getId(), c.getName());
    }

    public OrderDtos.OrderItemResponse toOrderItemResponse(OrderItem i) {
        return new OrderDtos.OrderItemResponse(
                i.getFoodItem() != null ? i.getFoodItem().getId() : null,
                i.getFoodName(),
                i.getUnitPrice(),
                i.getQuantity(),
                i.getLineTotal()
        );
    }

    public OrderDtos.StatusHistoryResponse toHistoryResponse(OrderStatusHistory h) {
        return new OrderDtos.StatusHistoryResponse(
                h.getStatus(),
                h.getNote(),
                h.getChangedBy() != null ? h.getChangedBy().getName() : "System",
                h.getChangedAt()
        );
    }

    public OrderDtos.OrderResponse toOrderResponse(Order order, List<OrderStatusHistory> history) {
        List<OrderDtos.OrderItemResponse> items = order.getItems().stream()
                .map(this::toOrderItemResponse)
                .toList();

        List<OrderDtos.StatusHistoryResponse> timeline = history == null
                ? List.of()
                : history.stream().map(this::toHistoryResponse).toList();

        boolean canCancel = order.getStatus() == OrderStatus.PENDING || order.getStatus() == OrderStatus.CONFIRMED;

        return new OrderDtos.OrderResponse(
                order.getId(),
                order.getCustomer().getId(),
                order.getCustomer().getName(),
                order.getRestaurant().getId(),
                order.getRestaurant().getName(),
                order.getRestaurant().getImageUrl(),
                order.getDeliveryPartner() != null ? order.getDeliveryPartner().getId() : null,
                order.getDeliveryPartner() != null ? order.getDeliveryPartner().getName() : null,
                order.getStatus(),
                order.getSubtotal(),
                order.getDeliveryFee(),
                order.getTax(),
                order.getTotalAmount(),
                order.getDeliveryAddress(),
                order.getContactName(),
                order.getContactPhone(),
                order.getPaymentMethod(),
                order.getPaymentStatus(),
                order.getCancellationReason(),
                order.getRejectionReason(),
                order.getOrderDate(),
                order.getUpdatedAt(),
                items,
                timeline,
                canCancel
        );
    }
}