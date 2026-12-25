package com.foodflow.controller;

import com.foodflow.dto.RestaurantDtos;
import com.foodflow.service.CatalogService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/foods")
@Tag(name = "Public Catalog", description = "Search available food items")
public class FoodController {

    private final CatalogService catalogService;

    public FoodController(CatalogService catalogService) {
        this.catalogService = catalogService;
    }

    @GetMapping
    @Operation(summary = "Search available food items by name, category or restaurant")
    public List<RestaurantDtos.FoodItemResponse> list(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) Long restaurantId) {
        return catalogService.searchFoods(search, category, restaurantId);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a single available food item")
    public RestaurantDtos.FoodItemResponse get(@PathVariable Long id) {
        return catalogService.getFood(id);
    }
}
