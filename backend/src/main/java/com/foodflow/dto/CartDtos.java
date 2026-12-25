package com.foodflow.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.util.List;

public final class CartDtos {

    private CartDtos() {}

    public record AddToCartRequest(
            @NotNull(message = "foodItemId is required")
            Long foodItemId,
            @Min(value = 1, message = "Quantity must be at least 1")
            @Max(value = 50, message = "Quantity can be at most 50")
            Integer quantity
    ) {}

    public record UpdateQuantityRequest(
            @NotNull(message = "quantity is required")
            @Min(value = 1, message = "Quantity must be at least 1")
            @Max(value = 50, message = "Quantity can be at most 50")
            Integer quantity
    ) {}

    public record CartItemResponse(
            Long id,
            Long foodItemId,
            String name,
            String imageUrl,
            BigDecimal unitPrice,
            int quantity,
            BigDecimal lineTotal,
            boolean available,
            Long restaurantId
    ) {}

    public record CartResponse(
            Long id,
            Long restaurantId,
            String restaurantName,
            List<CartItemResponse> items,
            BigDecimal subtotal,
            BigDecimal deliveryFee,
            BigDecimal tax,
            BigDecimal total,
            int totalItems
    ) {}
}