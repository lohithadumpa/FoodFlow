package com.foodflow.service;

import com.foodflow.dto.AdminDtos;
import com.foodflow.dto.OrderDtos;
import com.foodflow.dto.RestaurantDtos;
import com.foodflow.entity.*;
import com.foodflow.enums.AssignmentStatus;
import com.foodflow.enums.OrderStatus;
import com.foodflow.enums.RestaurantStatus;
import com.foodflow.enums.Role;
import com.foodflow.exception.BadRequestException;
import com.foodflow.exception.ConflictException;
import com.foodflow.exception.ResourceNotFoundException;
import com.foodflow.mapper.EntityMapper;
import com.foodflow.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.EnumSet;
import java.util.List;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final RestaurantRepository restaurantRepository;
    private final OrderRepository orderRepository;
    private final FoodItemRepository foodItemRepository;
    private final FoodCategoryRepository foodCategoryRepository;
    private final RestaurantCategoryRepository restaurantCategoryRepository;
    private final DeliveryAssignmentRepository assignmentRepository;
    private final EntityMapper mapper;
    private final OrderService orderService;

    public AdminService(UserRepository userRepository,
                        RestaurantRepository restaurantRepository,
                        OrderRepository orderRepository,
                        FoodItemRepository foodItemRepository,
                        FoodCategoryRepository foodCategoryRepository,
                        RestaurantCategoryRepository restaurantCategoryRepository,
                        DeliveryAssignmentRepository assignmentRepository,
                        EntityMapper mapper,
                        OrderService orderService) {
        this.userRepository = userRepository;
        this.restaurantRepository = restaurantRepository;
        this.orderRepository = orderRepository;
        this.foodItemRepository = foodItemRepository;
        this.foodCategoryRepository = foodCategoryRepository;
        this.restaurantCategoryRepository = restaurantCategoryRepository;
        this.assignmentRepository = assignmentRepository;
        this.mapper = mapper;
        this.orderService = orderService;
    }

    // ---------------- Dashboard ----------------

    @Transactional(readOnly = true)
    public AdminDtos.AdminDashboardResponse dashboard() {
        long totalUsers = userRepository.count();
        long totalCustomers = userRepository.countByRole(Role.CUSTOMER);
        long totalDeliveryPartners = userRepository.countByRole(Role.DELIVERY_PARTNER);
        long totalRestaurants = restaurantRepository.count();
        long totalOrders = orderRepository.count();
        BigDecimal totalRevenue = orderRepository.sumDeliveredRevenue();
        long pendingApprovals = restaurantRepository.countByStatus(RestaurantStatus.PENDING);
        long deliveredOrders = orderRepository.countByStatus(OrderStatus.DELIVERED);

        long activeOrders = 0;
        for (OrderStatus status : EnumSet.of(
                OrderStatus.PENDING, OrderStatus.CONFIRMED, OrderStatus.PREPARING,
                OrderStatus.READY_FOR_PICKUP, OrderStatus.ASSIGNED_TO_DELIVERY,
                OrderStatus.PICKED_UP, OrderStatus.OUT_FOR_DELIVERY)) {
            activeOrders += orderRepository.countByStatus(status);
        }

        List<OrderDtos.OrderResponse> recentOrders = orderRepository.findAllByOrderByOrderDateDesc().stream()
                .limit(10)
                .map(orderService::toResponse)
                .toList();

        List<AdminDtos.AdminRestaurantResponse> pendingRestaurants = restaurantRepository
                .findByStatus(RestaurantStatus.PENDING).stream()
                .map(this::toAdminRestaurant)
                .toList();

        return new AdminDtos.AdminDashboardResponse(
                totalUsers, totalCustomers, totalRestaurants, totalDeliveryPartners,
                totalOrders, totalRevenue, pendingApprovals, activeOrders, deliveredOrders,
                recentOrders, pendingRestaurants);
    }

    // ---------------- Users ----------------

    @Transactional(readOnly = true)
    public List<AdminDtos.AdminUserResponse> listUsers(Role role) {
        List<User> users = role != null
                ? userRepository.findByRoleOrderByCreatedAtDesc(role)
                : userRepository.findAllByOrderByCreatedAtDesc();
        return users.stream().map(this::toAdminUser).toList();
    }

    @Transactional
    public AdminDtos.AdminUserResponse toggleUserStatus(Long adminId, Long userId, boolean active) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        if (user.getRole() == Role.ADMIN) {
            throw new BadRequestException("Admin accounts cannot be deactivated through user management.");
        }
        if (user.getId().equals(adminId)) {
            throw new BadRequestException("You cannot change your own account status.");
        }
        user.setActive(active);
        userRepository.save(user);
        return toAdminUser(user);
    }

    @Transactional(readOnly = true)
    public List<AdminDtos.AdminUserResponse> listDeliveryPartners() {
        return userRepository.findByRoleOrderByCreatedAtDesc(Role.DELIVERY_PARTNER).stream()
                .map(this::toAdminUser)
                .toList();
    }

    private AdminDtos.AdminUserResponse toAdminUser(User user) {
        Long restaurantId = null;
        String restaurantName = null;
        String restaurantStatus = null;
        if (user.getRole() == Role.RESTAURANT_OWNER) {
            Restaurant restaurant = restaurantRepository.findByOwnerId(user.getId()).orElse(null);
            if (restaurant != null) {
                restaurantId = restaurant.getId();
                restaurantName = restaurant.getName();
                restaurantStatus = restaurant.getStatus().name();
            }
        }
        return new AdminDtos.AdminUserResponse(
                user.getId(), user.getName(), user.getEmail(), user.getPhone(), user.getRole(),
                user.isActive(), user.getCreatedAt(), restaurantId, restaurantName, restaurantStatus);
    }

    // ---------------- Restaurants ----------------

    @Transactional(readOnly = true)
    public List<AdminDtos.AdminRestaurantResponse> listRestaurants() {
        return restaurantRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::toAdminRestaurant)
                .toList();
    }

    @Transactional
    public AdminDtos.AdminRestaurantResponse approveRestaurant(Long restaurantId) {
        Restaurant restaurant = requireRestaurant(restaurantId);
        if (restaurant.getStatus() != RestaurantStatus.PENDING && restaurant.getStatus() != RestaurantStatus.REJECTED) {
            throw new BadRequestException("This restaurant is not awaiting approval.");
        }
        restaurant.setStatus(RestaurantStatus.APPROVED);
        restaurant.setRejectionReason(null);
        restaurantRepository.save(restaurant);
        return toAdminRestaurant(restaurant);
    }

    @Transactional
    public AdminDtos.AdminRestaurantResponse rejectRestaurant(Long restaurantId, String reason) {
        Restaurant restaurant = requireRestaurant(restaurantId);
        if (restaurant.getStatus() != RestaurantStatus.PENDING) {
            throw new BadRequestException("Only pending restaurant registrations can be rejected.");
        }
        restaurant.setStatus(RestaurantStatus.REJECTED);
        restaurant.setRejectionReason(reason.trim());
        restaurantRepository.save(restaurant);
        return toAdminRestaurant(restaurant);
    }

    @Transactional
    public AdminDtos.AdminRestaurantResponse setRestaurantStatus(Long restaurantId, RestaurantStatus status) {
        if (status != RestaurantStatus.APPROVED && status != RestaurantStatus.SUSPENDED) {
            throw new BadRequestException("Status must be APPROVED (activate) or SUSPENDED (deactivate).");
        }
        Restaurant restaurant = requireRestaurant(restaurantId);
        if (restaurant.getStatus() == RestaurantStatus.PENDING || restaurant.getStatus() == RestaurantStatus.REJECTED) {
            throw new BadRequestException("Restaurant must be approved before it can be activated or deactivated.");
        }
        restaurant.setStatus(status);
        restaurantRepository.save(restaurant);
        return toAdminRestaurant(restaurant);
    }

    private AdminDtos.AdminRestaurantResponse toAdminRestaurant(Restaurant r) {
        return new AdminDtos.AdminRestaurantResponse(
                r.getId(), r.getName(), r.getOwner().getName(), r.getOwner().getEmail(),
                r.getCuisine(), r.getCategory() != null ? r.getCategory().getName() : null,
                r.getCity(), r.getAddress(), r.getPhone(), r.getImageUrl(),
                r.getDeliveryFee(), r.getDeliveryTimeMinutes(), r.getAvgRating(),
                r.getStatus(), r.getRejectionReason(), r.getCreatedAt());
    }

    private Restaurant requireRestaurant(Long restaurantId) {
        return restaurantRepository.findById(restaurantId)
                .orElseThrow(() -> new ResourceNotFoundException("Restaurant not found."));
    }

    // ---------------- Order monitoring ----------------

    @Transactional(readOnly = true)
    public List<OrderDtos.OrderResponse> listOrders(OrderStatus status) {
        List<Order> orders = status != null
                ? orderRepository.findByStatusOrderByOrderDateDesc(status)
                : orderRepository.findAllByOrderByOrderDateDesc();
        return orders.stream().map(orderService::toResponse).toList();
    }

    @Transactional
    public OrderDtos.OrderResponse assignDeliveryPartner(Long adminId, Long orderId, Long partnerId) {
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found."));

        if (order.getStatus() != OrderStatus.READY_FOR_PICKUP) {
            throw new BadRequestException("Only orders ready for pickup can be assigned to a delivery partner.");
        }
        if (order.getDeliveryPartner() != null || assignmentRepository.existsByOrderId(orderId)) {
            throw new ConflictException("This order already has a delivery partner.");
        }

        User partner = userRepository.findById(partnerId)
                .orElseThrow(() -> new ResourceNotFoundException("Delivery partner not found."));
        if (partner.getRole() != Role.DELIVERY_PARTNER) {
            throw new BadRequestException("Selected user is not a delivery partner.");
        }
        if (!partner.isActive()) {
            throw new BadRequestException("Selected delivery partner is deactivated.");
        }
        User admin = userRepository.findById(adminId)
                .orElseThrow(() -> new ResourceNotFoundException("Admin not found."));

        order.setDeliveryPartner(partner);
        orderService.changeStatus(order, OrderStatus.ASSIGNED_TO_DELIVERY,
                "Assigned to delivery partner " + partner.getName() + " by admin", admin);

        DeliveryAssignment assignment = new DeliveryAssignment();
        assignment.setOrder(order);
        assignment.setDeliveryPartner(partner);
        assignment.setStatus(AssignmentStatus.ASSIGNED);
        assignment.setAssignedAt(LocalDateTime.now());
        assignmentRepository.save(assignment);

        orderRepository.save(order);
        return orderService.toResponse(order);
    }

    // ---------------- Food categories ----------------

    @Transactional(readOnly = true)
    public List<RestaurantDtos.CategoryResponse> listFoodCategories() {
        return foodCategoryRepository.findAll().stream().map(mapper::toCategoryResponse).toList();
    }

    @Transactional
    public RestaurantDtos.CategoryResponse createFoodCategory(AdminDtos.CategoryRequest req) {
        String name = req.name().trim();
        if (foodCategoryRepository.findByNameIgnoreCase(name).isPresent()) {
            throw new ConflictException("A food category with this name already exists.");
        }
        return mapper.toCategoryResponse(foodCategoryRepository.save(new FoodCategory(name)));
    }

    @Transactional
    public RestaurantDtos.CategoryResponse updateFoodCategory(Long id, AdminDtos.CategoryRequest req) {
        FoodCategory category = foodCategoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Food category not found."));
        String name = req.name().trim();
        foodCategoryRepository.findByNameIgnoreCase(name).ifPresent(existing -> {
            if (!existing.getId().equals(id)) {
                throw new ConflictException("A food category with this name already exists.");
            }
        });
        category.setName(name);
        foodCategoryRepository.save(category);
        return mapper.toCategoryResponse(category);
    }

    @Transactional
    public void deleteFoodCategory(Long id) {
        FoodCategory category = foodCategoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Food category not found."));
        if (foodItemRepository.existsByCategoryId(id)) {
            throw new BadRequestException("Cannot delete this category because food items are using it.");
        }
        foodCategoryRepository.delete(category);
    }

    // ---------------- Restaurant categories ----------------

    @Transactional(readOnly = true)
    public List<RestaurantDtos.CategoryResponse> listRestaurantCategories() {
        return restaurantCategoryRepository.findAll().stream().map(mapper::toCategoryResponse).toList();
    }

    @Transactional
    public RestaurantDtos.CategoryResponse createRestaurantCategory(AdminDtos.CategoryRequest req) {
        String name = req.name().trim();
        if (restaurantCategoryRepository.findByNameIgnoreCase(name).isPresent()) {
            throw new ConflictException("A restaurant category with this name already exists.");
        }
        return mapper.toCategoryResponse(restaurantCategoryRepository.save(new RestaurantCategory(name)));
    }

    @Transactional
    public RestaurantDtos.CategoryResponse updateRestaurantCategory(Long id, AdminDtos.CategoryRequest req) {
        RestaurantCategory category = restaurantCategoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Restaurant category not found."));
        String name = req.name().trim();
        restaurantCategoryRepository.findByNameIgnoreCase(name).ifPresent(existing -> {
            if (!existing.getId().equals(id)) {
                throw new ConflictException("A restaurant category with this name already exists.");
            }
        });
        category.setName(name);
        restaurantCategoryRepository.save(category);
        return mapper.toCategoryResponse(category);
    }

    @Transactional
    public void deleteRestaurantCategory(Long id) {
        RestaurantCategory category = restaurantCategoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Restaurant category not found."));
        if (restaurantRepository.existsByCategoryId(id)) {
            throw new BadRequestException("Cannot delete this category because restaurants are using it.");
        }
        restaurantCategoryRepository.delete(category);
    }
}
