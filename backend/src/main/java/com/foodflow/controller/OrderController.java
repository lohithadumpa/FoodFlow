package com.foodflow.controller;

import com.foodflow.dto.OrderDtos;
import com.foodflow.security.UserPrincipal;
import com.foodflow.service.OrderService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
@Tag(name = "Customer Orders", description = "Place, view, track and cancel own orders")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Place an order from my cart")
    public OrderDtos.OrderResponse placeOrder(@AuthenticationPrincipal UserPrincipal principal,
                                              @Valid @RequestBody OrderDtos.PlaceOrderRequest req) {
        return orderService.placeOrder(principal.id(), req);
    }

    @GetMapping
    @Operation(summary = "List my orders")
    public List<OrderDtos.OrderResponse> myOrders(@AuthenticationPrincipal UserPrincipal principal) {
        return orderService.getMyOrders(principal.id());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get one of my orders with its status timeline")
    public OrderDtos.OrderResponse getOrder(@AuthenticationPrincipal UserPrincipal principal, @PathVariable Long id) {
        return orderService.getMyOrder(principal.id(), id);
    }

    @PatchMapping("/{id}/cancel")
    @Operation(summary = "Cancel an eligible order (PENDING or CONFIRMED)")
    public OrderDtos.OrderResponse cancelOrder(@AuthenticationPrincipal UserPrincipal principal,
                                               @PathVariable Long id,
                                               @Valid @RequestBody OrderDtos.CancelOrderRequest req) {
        return orderService.cancelOrder(principal.id(), id, req);
    }
}
