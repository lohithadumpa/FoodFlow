package com.foodflow.controller;

import com.foodflow.dto.AdminDtos;
import com.foodflow.dto.OrderDtos;
import com.foodflow.dto.RestaurantDtos;
import com.foodflow.enums.OrderStatus;
import com.foodflow.enums.Role;
import com.foodflow.security.UserPrincipal;
import com.foodflow.service.AdminService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@Tag(name = "Admin", description = "Platform dashboard, user/restaurant management, order monitoring and categories")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/dashboard")
    @Operation(summary = "Platform-wide statistics, pending approvals and recent orders")
    public AdminDtos.AdminDashboardResponse dashboard() {
        return adminService.dashboard();
    }

    @GetMapping("/users")
    @Operation(summary = "List users, optionally filtered by role")
    public List<AdminDtos.AdminUserResponse> users(@RequestParam(required = false) Role role) {
        return adminService.listUsers(role);
    }

    @PatchMapping("/users/{userId}/status")
    @Operation(summary = "Activate or deactivate a user account")
    public AdminDtos.AdminUserResponse toggleUserStatus(@AuthenticationPrincipal UserPrincipal principal,
                                                        @PathVariable Long userId,
                                                        @Valid @RequestBody AdminDtos.ToggleStatusRequest req) {
        return adminService.toggleUserStatus(principal.id(), userId, req.active());
    }

    @GetMapping("/restaurants")
    @Operation(summary = "List all restaurants with their status")
    public List<AdminDtos.AdminRestaurantResponse> restaurants() {
        return adminService.listRestaurants();
    }

    @PatchMapping("/restaurants/{restaurantId}/approve")
    @Operation(summary = "Approve a pending restaurant registration")
    public AdminDtos.AdminRestaurantResponse approveRestaurant(@PathVariable Long restaurantId) {
        return adminService.approveRestaurant(restaurantId);
    }

    @PatchMapping("/restaurants/{restaurantId}/reject")
    @Operation(summary = "Reject a pending restaurant registration with a reason")
    public AdminDtos.AdminRestaurantResponse rejectRestaurant(@PathVariable Long restaurantId,
                                                              @Valid @RequestBody AdminDtos.RejectRequest req) {
        return adminService.rejectRestaurant(restaurantId, req.reason());
    }

    @PatchMapping("/restaurants/{restaurantId}/status")
    @Operation(summary = "Activate (APPROVED) or deactivate (SUSPENDED) an approved restaurant")
    public AdminDtos.AdminRestaurantResponse setRestaurantStatus(@PathVariable Long restaurantId,
                                                                 @Valid @RequestBody AdminDtos.RestaurantStatusRequest req) {
        return adminService.setRestaurantStatus(restaurantId, req.status());
    }

    @GetMapping("/delivery-partners")
    @Operation(summary = "List delivery partners")
    public List<AdminDtos.AdminUserResponse> deliveryPartners() {
        return adminService.listDeliveryPartners();
    }

    @GetMapping("/orders")
    @Operation(summary = "Monitor all platform orders, optionally filtered by status")
    public List<OrderDtos.OrderResponse> orders(@RequestParam(required = false) OrderStatus status) {
        return adminService.listOrders(status);
    }

    @PostMapping("/orders/{orderId}/assign")
    @Operation(summary = "Assign a delivery partner to an order that is ready for pickup")
    public OrderDtos.OrderResponse assignDeliveryPartner(@AuthenticationPrincipal UserPrincipal principal,
                                                         @PathVariable Long orderId,
                                                         @Valid @RequestBody AdminDtos.AssignDeliveryRequest req) {
        return adminService.assignDeliveryPartner(principal.id(), orderId, req.deliveryPartnerId());
    }

    // ---------- Food categories ----------

    @GetMapping("/categories/food")
    @Operation(summary = "List food categories")
    public List<RestaurantDtos.CategoryResponse> foodCategories() {
        return adminService.listFoodCategories();
    }

    @PostMapping("/categories/food")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create a food category")
    public RestaurantDtos.CategoryResponse createFoodCategory(@Valid @RequestBody AdminDtos.CategoryRequest req) {
        return adminService.createFoodCategory(req);
    }

    @PutMapping("/categories/food/{id}")
    @Operation(summary = "Rename a food category")
    public RestaurantDtos.CategoryResponse updateFoodCategory(@PathVariable Long id,
                                                              @Valid @RequestBody AdminDtos.CategoryRequest req) {
        return adminService.updateFoodCategory(id, req);
    }

    @DeleteMapping("/categories/food/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Delete an unused food category")
    public void deleteFoodCategory(@PathVariable Long id) {
        adminService.deleteFoodCategory(id);
    }

    // ---------- Restaurant categories ----------

    @GetMapping("/categories/restaurant")
    @Operation(summary = "List restaurant categories")
    public List<RestaurantDtos.CategoryResponse> restaurantCategories() {
        return adminService.listRestaurantCategories();
    }

    @PostMapping("/categories/restaurant")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create a restaurant category")
    public RestaurantDtos.CategoryResponse createRestaurantCategory(@Valid @RequestBody AdminDtos.CategoryRequest req) {
        return adminService.createRestaurantCategory(req);
    }

    @PutMapping("/categories/restaurant/{id}")
    @Operation(summary = "Rename a restaurant category")
    public RestaurantDtos.CategoryResponse updateRestaurantCategory(@PathVariable Long id,
                                                                    @Valid @RequestBody AdminDtos.CategoryRequest req) {
        return adminService.updateRestaurantCategory(id, req);
    }

    @DeleteMapping("/categories/restaurant/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Delete an unused restaurant category")
    public void deleteRestaurantCategory(@PathVariable Long id) {
        adminService.deleteRestaurantCategory(id);
    }
}
