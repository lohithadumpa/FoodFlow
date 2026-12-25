package com.foodflow.dto;

import com.foodflow.enums.OrderStatus;
import com.foodflow.enums.PaymentMethod;
import com.foodflow.enums.PaymentStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public final class OrderDtos {

    private OrderDtos() {}

    public record NewAddressInput(
            @Size(max = 40)
            String label,
            @NotBlank(message = "Address is required")
            @Size(max = 500)
            String address,
            @NotBlank(message = "City is required")
            @Size(max = 100)
            String city,
            @Size(max = 10)
            String pincode,
            @Size(max = 20)
            String phone
    ) {}

    public record PlaceOrderRequest(
            Long addressId,
            @Valid
            NewAddressInput newAddress,
            @NotBlank(message = "Contact name is required")
            @Size(max = 120)
            String contactName,
            @NotBlank(message = "Contact phone is required")
            @Size(max = 20)
            String contactPhone,
            @NotNull(message = "Payment method is required")
            PaymentMethod paymentMethod
    ) {}

    public record CancelOrderRequest(
            @NotBlank(message = "Cancellation reason is required")
            @Size(max = 500)
            String reason
    ) {}

    public record OrderItemResponse(
            Long foodItemId,
            String foodName,
            BigDecimal unitPrice,
            int quantity,
            BigDecimal lineTotal
    ) {}

    public record StatusHistoryResponse(
            OrderStatus status,
            String note,
            String changedByName,
            LocalDateTime changedAt
    ) {}

    public record OrderResponse(
            Long id,
            Long customerId,
            String customerName,
            Long restaurantId,
            String restaurantName,
            String restaurantImageUrl,
            Long deliveryPartnerId,
            String deliveryPartnerName,
            OrderStatus status,
            BigDecimal subtotal,
            BigDecimal deliveryFee,
            BigDecimal tax,
            BigDecimal totalAmount,
            String deliveryAddress,
            String contactName,
            String contactPhone,
            PaymentMethod paymentMethod,
            PaymentStatus paymentStatus,
            String cancellationReason,
            String rejectionReason,
            LocalDateTime orderDate,
            LocalDateTime updatedAt,
            List<OrderItemResponse> items,
            List<StatusHistoryResponse> timeline,
            boolean canCancel
    ) {}

    public record UpdateOrderStatusRequest(
            @NotNull(message = "status is required")
            OrderStatus status,
            @Size(max = 500)
            String note
    ) {}

    public record RejectOrderRequest(
            @NotBlank(message = "Rejection reason is required")
            @Size(max = 500)
            String reason
    ) {}
}