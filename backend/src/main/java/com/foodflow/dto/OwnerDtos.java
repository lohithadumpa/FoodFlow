package com.foodflow.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public final class OwnerDtos {

    private OwnerDtos() {}

    public record OwnerDashboardResponse(
            RestaurantDtos.RestaurantSummary restaurant,
            long totalOrders,
            long pendingOrders,
            long preparingOrders,
            long completedOrders,
            long cancelledOrders,
            BigDecimal totalRevenue,
            long menuItemsCount,
            List<OrderDtos.OrderResponse> recentOrders
    ) {}

    public record SalesPoint(
            LocalDate date,
            long orders,
            BigDecimal revenue
    ) {}

    public record TopItemResponse(
            String foodName,
            long quantitySold,
            BigDecimal revenue
    ) {}

    public record OwnerReportResponse(
            long totalOrders,
            BigDecimal totalRevenue,
            List<SalesPoint> daily,
            List<SalesPoint> weekly,
            List<SalesPoint> monthly,
            List<TopItemResponse> topItems
    ) {}
}