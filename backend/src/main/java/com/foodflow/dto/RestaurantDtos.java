package com.foodflow.dto;

import com.foodflow.enums.RestaurantStatus;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.util.List;

public final class RestaurantDtos {

    private RestaurantDtos() {}

    public record RestaurantSummary(
            Long id,
            String name,
            String description,
            String cuisine,
            String category,
            String imageUrl,
            String address,
            String city,
            String phone,
            BigDecimal deliveryFee,
            int deliveryTimeMinutes,
            BigDecimal avgRating,
            RestaurantStatus status,
            String rejectionReason
    ) {}

    public record FoodItemResponse(
            Long id,
            Long restaurantId,
            String restaurantName,
            String name,
            String description,
            BigDecimal price,
            String category,
            String imageUrl,
            boolean available
    ) {}

    public record RestaurantDetail(
            RestaurantSummary restaurant,
            List<FoodItemResponse> menu,
            List<String> menuCategories
    ) {}

    public record FoodItemRequest(
            @NotBlank(message = "Name is required")
            @Size(max = 150)
            String name,
            @Size(max = 1000)
            String description,
            @NotNull(message = "Price is required")
            @DecimalMin(value = "0.01", message = "Price must be greater than 0")
            @DecimalMax(value = "100000.00", message = "Price is too large")
            BigDecimal price,
            @NotBlank(message = "Category is required")
            String category,
            @Size(max = 500)
            String imageUrl,
            Boolean available
    ) {}

    public record AvailabilityRequest(
            @NotNull(message = "available is required")
            Boolean available
    ) {}

    public record RestaurantProfileUpdateRequest(
            @NotBlank(message = "Name is required")
            @Size(max = 150)
            String name,
            @Size(max = 1000)
            String description,
            @Size(max = 150)
            String cuisine,
            @Size(max = 500)
            String imageUrl,
            @NotBlank(message = "Address is required")
            @Size(max = 255)
            String address,
            @Size(max = 100)
            String city,
            @Size(max = 20)
            String phone,
            @NotNull(message = "Delivery fee is required")
            @DecimalMin(value = "0.00", message = "Delivery fee cannot be negative")
            @DecimalMax(value = "500.00", message = "Delivery fee is too large")
            BigDecimal deliveryFee,
            @NotNull(message = "Delivery time is required")
            @Min(value = 5, message = "Delivery time must be at least 5 minutes")
            @Max(value = 240, message = "Delivery time must be at most 240 minutes")
            Integer deliveryTimeMinutes,
            String category
    ) {}

    public record CategoryResponse(Long id, String name) {}

    public record CategoryRequest(
            @NotBlank(message = "Category name is required")
            @Size(max = 80)
            String name
    ) {}
}