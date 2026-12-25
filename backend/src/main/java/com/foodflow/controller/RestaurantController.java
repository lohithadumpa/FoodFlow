package com.foodflow.controller;

import com.foodflow.dto.RestaurantDtos;
import com.foodflow.service.CatalogService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/restaurants")
@Tag(name = "Public Catalog", description = "Browse approved restaurants")
public class RestaurantController {

    private final CatalogService catalogService;

    public RestaurantController(CatalogService catalogService) {
        this.catalogService = catalogService;
    }

    @GetMapping
    @Operation(summary = "List approved restaurants with optional search, category filter and sorting")
    public List<RestaurantDtos.RestaurantSummary> list(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String sort) {
        return catalogService.listRestaurants(search, category, sort);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get an approved restaurant with its full menu")
    public RestaurantDtos.RestaurantDetail get(@PathVariable Long id) {
        return catalogService.getRestaurant(id);
    }
}
