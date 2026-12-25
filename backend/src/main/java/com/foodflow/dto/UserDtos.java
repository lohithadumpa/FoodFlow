package com.foodflow.dto;

import com.foodflow.enums.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public final class UserDtos {

    private UserDtos() {}

    public record UserResponse(
            Long id,
            String name,
            String email,
            String phone,
            Role role,
            boolean active,
            LocalDateTime createdAt
    ) {}

    public record UpdateProfileRequest(
            @NotBlank(message = "Name is required")
            @Size(min = 2, max = 120, message = "Name must be 2-120 characters")
            String name,
            @NotBlank(message = "Email is required")
            @Email(message = "Invalid email address")
            String email,
            @Size(max = 20, message = "Phone can be at most 20 characters")
            String phone
    ) {}

    public record AddressRequest(
            @Size(max = 40, message = "Label can be at most 40 characters")
            String label,
            @NotBlank(message = "Address is required")
            @Size(max = 500, message = "Address is too long")
            String address,
            @NotBlank(message = "City is required")
            @Size(max = 100)
            String city,
            @Size(max = 10, message = "Pincode can be at most 10 characters")
            String pincode,
            @Size(max = 20)
            String phone,
            Boolean isDefault
    ) {}

    public record AddressResponse(
            Long id,
            String label,
            String address,
            String city,
            String pincode,
            String phone,
            boolean isDefault
    ) {}
}