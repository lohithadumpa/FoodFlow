package com.foodflow.controller;

import com.foodflow.dto.RestaurantDtos;
import com.foodflow.security.UserPrincipal;
import com.foodflow.service.FavoriteService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/favorites")
@Tag(name = "Favorites", description = "Favorite food items for the authenticated customer")
public class FavoriteController {

    private final FavoriteService favoriteService;

    public FavoriteController(FavoriteService favoriteService) {
        this.favoriteService = favoriteService;
    }

    @GetMapping
    @Operation(summary = "List my favorite food items")
    public List<RestaurantDtos.FoodItemResponse> list(@AuthenticationPrincipal UserPrincipal principal) {
        return favoriteService.list(principal.id());
    }

    @GetMapping("/ids")
    @Operation(summary = "List IDs of my favorite food items")
    public List<Long> ids(@AuthenticationPrincipal UserPrincipal principal) {
        return favoriteService.ids(principal.id());
    }

    @PostMapping("/{foodId}")
    @Operation(summary = "Add a food item to favorites")
    public List<Long> add(@AuthenticationPrincipal UserPrincipal principal, @PathVariable Long foodId) {
        return favoriteService.add(principal.id(), foodId);
    }

    @DeleteMapping("/{foodId}")
    @Operation(summary = "Remove a food item from favorites")
    public List<Long> remove(@AuthenticationPrincipal UserPrincipal principal, @PathVariable Long foodId) {
        return favoriteService.remove(principal.id(), foodId);
    }
}
