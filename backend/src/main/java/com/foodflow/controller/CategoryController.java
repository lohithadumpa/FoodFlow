package com.foodflow.controller;

import com.foodflow.dto.RestaurantDtos;
import com.foodflow.service.CatalogService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/categories")
@Tag(name = "Public Catalog", description = "Food and restaurant categories")
public class CategoryController {

    private final CatalogService catalogService;

    public CategoryController(CatalogService catalogService) {
        this.catalogService = catalogService;
    }

    @GetMapping("/food")
    @Operation(summary = "List food categories")
    public List<RestaurantDtos.CategoryResponse> foodCategories() {
        return catalogService.listFoodCategories();
    }

    @GetMapping("/restaurant")
    @Operation(summary = "List restaurant categories")
    public List<RestaurantDtos.CategoryResponse> restaurantCategories() {
        return catalogService.listRestaurantCategories();
    }
}
