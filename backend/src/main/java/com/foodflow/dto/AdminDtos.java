package com.foodflow.dto;

import com.foodflow.enums.RestaurantStatus;
import com.foodflow.enums.Role;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public final class AdminDtos {

    private AdminDtos() {}

    public record AdminDashboardResponse(
            long totalUsers,
            long totalCustomers,
            long totalRestaurants,
            long totalDeliveryPartners,
            long totalOrders,
            BigDecimal totalRevenue,
            long pendingRestaurantApprovals,
            long activeOrders,
            long deliveredOrders,
            List<OrderDtos.OrderResponse> recentOrders,
            List<AdminRestaurantResponse> pendingRestaurants
    ) {}

    public record AdminUserResponse(
            Long id,
            String name,
            String email,
            String phone,
            Role role,
            boolean active,
            LocalDateTime createdAt,
            Long restaurantId,
            String restaurantName,
            String restaurantStatus
    ) {}

    public record AdminRestaurantResponse(
            Long id,
            String name,
            String ownerName,
            String ownerEmail,
            String cuisine,
            String category,
            String city,
            String address,
            String phone,
            String imageUrl,
            BigDecimal deliveryFee,
            int deliveryTimeMinutes,
            BigDecimal avgRating,
            RestaurantStatus status,
            String rejectionReason,
            LocalDateTime createdAt
    ) {}

    public record ToggleStatusRequest(
            @NotNull(message = "active is required")
            Boolean active
    ) {}

    public record AssignDeliveryRequest(
            @NotNull(message = "deliveryPartnerId is required")
            Long deliveryPartnerId
    ) {}

    public record CategoryRequest(
            @NotBlank(message = "Category name is required")
            @Size(max = 80)
            String name
    ) {}

    public record RejectRequest(
            @NotBlank(message = "Reason is required")
            @Size(max = 500)
            String reason
    ) {}

    public record RestaurantStatusRequest(
            @NotNull(message = "status is required")
            RestaurantStatus status
    ) {}
}