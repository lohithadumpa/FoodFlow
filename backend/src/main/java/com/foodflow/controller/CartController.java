package com.foodflow.controller;

import com.foodflow.dto.CartDtos;
import com.foodflow.security.UserPrincipal;
import com.foodflow.service.CartService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/cart")
@Tag(name = "Cart", description = "Persisted cart for the authenticated customer")
public class CartController {

    private final CartService cartService;

    public CartController(CartService cartService) {
        this.cartService = cartService;
    }

    @GetMapping
    @Operation(summary = "Get my cart with totals")
    public CartDtos.CartResponse getCart(@AuthenticationPrincipal UserPrincipal principal) {
        return cartService.getCart(principal.id());
    }

    @PostMapping("/items")
    @Operation(summary = "Add a food item to my cart (single restaurant per order)")
    public CartDtos.CartResponse addItem(@AuthenticationPrincipal UserPrincipal principal,
                                         @Valid @RequestBody CartDtos.AddToCartRequest req) {
        return cartService.addItem(principal.id(), req);
    }

    @PutMapping("/items/{itemId}")
    @Operation(summary = "Update quantity of a cart item (1-50)")
    public CartDtos.CartResponse updateQuantity(@AuthenticationPrincipal UserPrincipal principal,
                                                @PathVariable Long itemId,
                                                @Valid @RequestBody CartDtos.UpdateQuantityRequest req) {
        return cartService.updateQuantity(principal.id(), itemId, req);
    }

    @DeleteMapping("/items/{itemId}")
    @Operation(summary = "Remove an item from my cart")
    public CartDtos.CartResponse removeItem(@AuthenticationPrincipal UserPrincipal principal,
                                            @PathVariable Long itemId) {
        return cartService.removeItem(principal.id(), itemId);
    }

    @DeleteMapping
    @Operation(summary = "Clear my cart")
    public CartDtos.CartResponse clearCart(@AuthenticationPrincipal UserPrincipal principal) {
        return cartService.clearCart(principal.id());
    }
}
