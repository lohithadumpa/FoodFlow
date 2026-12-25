package com.foodflow.controller;

import com.foodflow.dto.OrderDtos;
import com.foodflow.dto.OwnerDtos;
import com.foodflow.dto.RestaurantDtos;
import com.foodflow.enums.OrderStatus;
import com.foodflow.security.UserPrincipal;
import com.foodflow.service.OwnerService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/restaurant")
@Tag(name = "Restaurant Owner", description = "Owner dashboard, menu management, order processing and reports")
public class OwnerController {

    private final OwnerService ownerService;

    public OwnerController(OwnerService ownerService) {
        this.ownerService = ownerService;
    }

    @GetMapping("/dashboard")
    @Operation(summary = "Restaurant overview statistics and recent orders")
    public OwnerDtos.OwnerDashboardResponse dashboard(@AuthenticationPrincipal UserPrincipal principal) {
        return ownerService.dashboard(principal.id());
    }

    @GetMapping("/profile")
    @Operation(summary = "Get my restaurant profile")
    public RestaurantDtos.RestaurantSummary getProfile(@AuthenticationPrincipal UserPrincipal principal) {
        return ownerService.getMyRestaurant(principal.id());
    }

    @PutMapping("/profile")
    @Operation(summary = "Update my restaurant profile")
    public RestaurantDtos.RestaurantSummary updateProfile(@AuthenticationPrincipal UserPrincipal principal,
                                                          @Valid @RequestBody RestaurantDtos.RestaurantProfileUpdateRequest req) {
        return ownerService.updateProfile(principal.id(), req);
    }

    @GetMapping("/menu")
    @Operation(summary = "List my menu items")
    public List<RestaurantDtos.FoodItemResponse> listMenu(@AuthenticationPrincipal UserPrincipal principal) {
        return ownerService.listMenu(principal.id());
    }

    @PostMapping("/menu")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Add a food item to my menu")
    public RestaurantDtos.FoodItemResponse addFood(@AuthenticationPrincipal UserPrincipal principal,
                                                   @Valid @RequestBody RestaurantDtos.FoodItemRequest req) {
        return ownerService.addFood(principal.id(), req);
    }

    @PutMapping("/menu/{foodId}")
    @Operation(summary = "Edit one of my food items")
    public RestaurantDtos.FoodItemResponse updateFood(@AuthenticationPrincipal UserPrincipal principal,
                                                      @PathVariable Long foodId,
                                                      @Valid @RequestBody RestaurantDtos.FoodItemRequest req) {
        return ownerService.updateFood(principal.id(), foodId, req);
    }

    @PatchMapping("/menu/{foodId}/availability")
    @Operation(summary = "Toggle availability of one of my food items")
    public RestaurantDtos.FoodItemResponse setAvailability(@AuthenticationPrincipal UserPrincipal principal,
                                                           @PathVariable Long foodId,
                                                           @Valid @RequestBody RestaurantDtos.AvailabilityRequest req) {
        return ownerService.setAvailability(principal.id(), foodId, req.available());
    }

    @DeleteMapping("/menu/{foodId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Delete one of my food items")
    public void deleteFood(@AuthenticationPrincipal UserPrincipal principal, @PathVariable Long foodId) {
        ownerService.deleteFood(principal.id(), foodId);
    }

    @GetMapping("/orders")
    @Operation(summary = "List orders for my restaurant, optionally filtered by status")
    public List<OrderDtos.OrderResponse> listOrders(@AuthenticationPrincipal UserPrincipal principal,
                                                   @RequestParam(required = false) OrderStatus status) {
        return ownerService.listOrders(principal.id(), status);
    }

    @GetMapping("/orders/{orderId}")
    @Operation(summary = "Get one order for my restaurant")
    public OrderDtos.OrderResponse getOrder(@AuthenticationPrincipal UserPrincipal principal,
                                            @PathVariable Long orderId) {
        return ownerService.getOrder(principal.id(), orderId);
    }

    @PatchMapping("/orders/{orderId}/accept")
    @Operation(summary = "Accept a pending order")
    public OrderDtos.OrderResponse acceptOrder(@AuthenticationPrincipal UserPrincipal principal,
                                               @PathVariable Long orderId) {
        return ownerService.acceptOrder(principal.id(), orderId);
    }

    @PatchMapping("/orders/{orderId}/reject")
    @Operation(summary = "Reject a pending order with a reason")
    public OrderDtos.OrderResponse rejectOrder(@AuthenticationPrincipal UserPrincipal principal,
                                               @PathVariable Long orderId,
                                               @Valid @RequestBody OrderDtos.RejectOrderRequest req) {
        return ownerService.rejectOrder(principal.id(), orderId, req);
    }

    @PatchMapping("/orders/{orderId}/status")
    @Operation(summary = "Move an order to PREPARING or READY_FOR_PICKUP")
    public OrderDtos.OrderResponse updateStatus(@AuthenticationPrincipal UserPrincipal principal,
                                                @PathVariable Long orderId,
                                                @Valid @RequestBody OrderDtos.UpdateOrderStatusRequest req) {
        return ownerService.updateOrderStatus(principal.id(), orderId, req);
    }

    @GetMapping("/reports")
    @Operation(summary = "Daily, weekly and monthly sales reports plus top items")
    public OwnerDtos.OwnerReportResponse reports(@AuthenticationPrincipal UserPrincipal principal) {
        return ownerService.reports(principal.id());
    }
}
