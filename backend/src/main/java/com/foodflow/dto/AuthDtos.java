package com.foodflow.dto;

import com.foodflow.enums.Role;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public final class AuthDtos {

    private AuthDtos() {}

    public record RegisterRequest(
            @NotBlank(message = "Name is required")
            @Size(min = 2, max = 120, message = "Name must be 2-120 characters")
            String name,

            @NotBlank(message = "Email is required")
            @Email(message = "Invalid email address")
            String email,

            @NotBlank(message = "Password is required")
            @Size(min = 6, max = 100, message = "Password must be at least 6 characters")
            String password,

            @Size(max = 20, message = "Phone can be at most 20 characters")
            String phone,

            @NotNull(message = "Role is required")
            Role role,

            // Optional restaurant details when role = RESTAURANT_OWNER
            String restaurantName,
            String cuisine,
            String address,
            String city,
            @DecimalMin(value = "0.00", message = "Delivery fee cannot be negative")
            BigDecimal deliveryFee,
            @Min(value = 5, message = "Delivery time must be at least 5 minutes")
            @Max(value = 240, message = "Delivery time must be at most 240 minutes")
            Integer deliveryTimeMinutes,
            String imageUrl
    ) {}

    public record LoginRequest(
            @NotBlank(message = "Email is required")
            @Email(message = "Invalid email address")
            String email,

            @NotBlank(message = "Password is required")
            String password
    ) {}

    public record AuthResponse(
            String token,
            UserDtos.UserResponse user
    ) {}

    public record MessageResponse(String message) {}
}