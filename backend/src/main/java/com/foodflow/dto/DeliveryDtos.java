package com.foodflow.dto;

import java.math.BigDecimal;
import java.util.List;

public final class DeliveryDtos {

    private DeliveryDtos() {}

    public record DeliveryDashboardResponse(
            int availableCount,
            int activeCount,
            int completedCount,
            BigDecimal earnings,
            BigDecimal earningPerDelivery,
            List<OrderDtos.OrderResponse> availableDeliveries,
            List<OrderDtos.OrderResponse> activeDeliveries,
            List<OrderDtos.OrderResponse> history
    ) {}
}