package com.foodflow.controller;

import com.foodflow.dto.DeliveryDtos;
import com.foodflow.dto.OrderDtos;
import com.foodflow.security.UserPrincipal;
import com.foodflow.service.DeliveryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/delivery")
@Tag(name = "Delivery Partner", description = "Available assignments, assigned deliveries, status updates and earnings")
public class DeliveryController {

    private final DeliveryService deliveryService;

    public DeliveryController(DeliveryService deliveryService) {
        this.deliveryService = deliveryService;
    }

    @GetMapping("/dashboard")
    @Operation(summary = "Delivery dashboard: available pool, active deliveries, history and earnings")
    public DeliveryDtos.DeliveryDashboardResponse dashboard(@AuthenticationPrincipal UserPrincipal principal) {
        return deliveryService.dashboard(principal.id());
    }

    @PostMapping("/orders/{orderId}/accept")
    @Operation(summary = "Accept an eligible order that is ready for pickup")
    public OrderDtos.OrderResponse acceptOrder(@AuthenticationPrincipal UserPrincipal principal,
                                              @PathVariable Long orderId) {
        return deliveryService.acceptOrder(principal.id(), orderId);
    }

    @PatchMapping("/orders/{orderId}/status")
    @Operation(summary = "Update delivery status: PICKED_UP, OUT_FOR_DELIVERY or DELIVERED")
    public OrderDtos.OrderResponse updateStatus(@AuthenticationPrincipal UserPrincipal principal,
                                                @PathVariable Long orderId,
                                                @Valid @RequestBody OrderDtos.UpdateOrderStatusRequest req) {
        return deliveryService.updateOrderStatus(principal.id(), orderId, req);
    }
}
