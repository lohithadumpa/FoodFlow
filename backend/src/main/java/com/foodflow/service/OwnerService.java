package com.foodflow.service;

import com.foodflow.dto.OrderDtos;
import com.foodflow.dto.OwnerDtos;
import com.foodflow.dto.RestaurantDtos;
import com.foodflow.entity.*;
import com.foodflow.enums.OrderStatus;
import com.foodflow.enums.PaymentStatus;
import com.foodflow.enums.RestaurantStatus;
import com.foodflow.exception.BadRequestException;
import com.foodflow.exception.ForbiddenException;
import com.foodflow.exception.ResourceNotFoundException;
import com.foodflow.mapper.EntityMapper;
import com.foodflow.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.temporal.TemporalAdjusters;
import java.util.*;

@Service
public class OwnerService {

    private final RestaurantRepository restaurantRepository;
    private final FoodItemRepository foodItemRepository;
    private final FoodCategoryRepository foodCategoryRepository;
    private final RestaurantCategoryRepository restaurantCategoryRepository;
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final CartItemRepository cartItemRepository;
    private final FavoriteRepository favoriteRepository;
    private final EntityMapper mapper;
    private final OrderService orderService;

    public OwnerService(RestaurantRepository restaurantRepository,
                        FoodItemRepository foodItemRepository,
                        FoodCategoryRepository foodCategoryRepository,
                        RestaurantCategoryRepository restaurantCategoryRepository,
                        OrderRepository orderRepository,
                        OrderItemRepository orderItemRepository,
                        CartItemRepository cartItemRepository,
                        FavoriteRepository favoriteRepository,
                        EntityMapper mapper,
                        OrderService orderService) {
        this.restaurantRepository = restaurantRepository;
        this.foodItemRepository = foodItemRepository;
        this.foodCategoryRepository = foodCategoryRepository;
        this.restaurantCategoryRepository = restaurantCategoryRepository;
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.cartItemRepository = cartItemRepository;
        this.favoriteRepository = favoriteRepository;
        this.mapper = mapper;
        this.orderService = orderService;
    }

    // ---------------- Restaurant profile ----------------

    @Transactional(readOnly = true)
    public RestaurantDtos.RestaurantSummary getMyRestaurant(Long ownerId) {
        return mapper.toRestaurantSummary(requireRestaurant(ownerId));
    }

    @Transactional
    public RestaurantDtos.RestaurantSummary updateProfile(Long ownerId, RestaurantDtos.RestaurantProfileUpdateRequest req) {
        Restaurant restaurant = requireRestaurant(ownerId);
        restaurant.setName(req.name().trim());
        restaurant.setDescription(req.description());
        restaurant.setCuisine(req.cuisine());
        restaurant.setImageUrl(req.imageUrl());
        restaurant.setAddress(req.address().trim());
        restaurant.setCity(req.city() != null ? req.city().trim() : null);
        restaurant.setPhone(req.phone() != null ? req.phone().trim() : null);
        restaurant.setDeliveryFee(req.deliveryFee().setScale(2, RoundingMode.HALF_UP));
        restaurant.setDeliveryTimeMinutes(req.deliveryTimeMinutes());

        if (req.category() != null && !req.category().isBlank()) {
            String categoryName = req.category().trim();
            RestaurantCategory category = restaurantCategoryRepository.findByNameIgnoreCase(categoryName)
                    .orElseGet(() -> restaurantCategoryRepository.save(new RestaurantCategory(categoryName)));
            restaurant.setCategory(category);
        }
        restaurantRepository.save(restaurant);
        return mapper.toRestaurantSummary(restaurant);
    }

    // ---------------- Dashboard ----------------

    @Transactional(readOnly = true)
    public OwnerDtos.OwnerDashboardResponse dashboard(Long ownerId) {
        Restaurant restaurant = requireRestaurant(ownerId);
        Long rid = restaurant.getId();

        long totalOrders = orderRepository.countByRestaurantId(rid);
        long pendingOrders = orderRepository.countByRestaurantIdAndStatus(rid, OrderStatus.PENDING);
        long preparingOrders = orderRepository.countByRestaurantIdAndStatus(rid, OrderStatus.PREPARING);
        long completedOrders = orderRepository.countByRestaurantIdAndStatus(rid, OrderStatus.DELIVERED);
        long cancelledOrders = orderRepository.countByRestaurantIdAndStatus(rid, OrderStatus.CANCELLED)
                + orderRepository.countByRestaurantIdAndStatus(rid, OrderStatus.REJECTED);
        BigDecimal totalRevenue = orderRepository.sumDeliveredRevenueByRestaurant(rid);
        long menuItemsCount = foodItemRepository.countByRestaurantId(rid);

        List<OrderDtos.OrderResponse> recentOrders = orderRepository
                .findByRestaurantIdOrderByOrderDateDesc(rid).stream()
                .limit(10)
                .map(orderService::toResponse)
                .toList();

        return new OwnerDtos.OwnerDashboardResponse(
                mapper.toRestaurantSummary(restaurant),
                totalOrders, pendingOrders, preparingOrders, completedOrders, cancelledOrders,
                totalRevenue, menuItemsCount, recentOrders);
    }

    // ---------------- Menu management ----------------

    @Transactional(readOnly = true)
    public List<RestaurantDtos.FoodItemResponse> listMenu(Long ownerId) {
        Restaurant restaurant = requireRestaurant(ownerId);
        return foodItemRepository.findByRestaurantIdOrderByNameAsc(restaurant.getId()).stream()
                .map(mapper::toFoodItemResponse)
                .toList();
    }

    @Transactional
    public RestaurantDtos.FoodItemResponse addFood(Long ownerId, RestaurantDtos.FoodItemRequest req) {
        Restaurant restaurant = requireRestaurant(ownerId);
        ensureMenuEditable(restaurant);

        FoodCategory category = resolveFoodCategory(req.category());

        FoodItem item = new FoodItem();
        item.setRestaurant(restaurant);
        item.setCategory(category);
        applyFoodFields(item, req);
        if (req.available() != null) {
            item.setAvailable(req.available());
        }
        foodItemRepository.save(item);
        return mapper.toFoodItemResponse(item);
    }

    @Transactional
    public RestaurantDtos.FoodItemResponse updateFood(Long ownerId, Long foodId, RestaurantDtos.FoodItemRequest req) {
        Restaurant restaurant = requireRestaurant(ownerId);
        ensureMenuEditable(restaurant);
        FoodItem item = requireOwnedFood(restaurant, foodId);

        FoodCategory category = resolveFoodCategory(req.category());
        item.setCategory(category);
        applyFoodFields(item, req);
        if (req.available() != null) {
            item.setAvailable(req.available());
        }
        foodItemRepository.save(item);
        return mapper.toFoodItemResponse(item);
    }

    @Transactional
    public RestaurantDtos.FoodItemResponse setAvailability(Long ownerId, Long foodId, boolean available) {
        Restaurant restaurant = requireRestaurant(ownerId);
        ensureMenuEditable(restaurant);
        FoodItem item = requireOwnedFood(restaurant, foodId);
        item.setAvailable(available);
        foodItemRepository.save(item);
        return mapper.toFoodItemResponse(item);
    }

    @Transactional
    public void deleteFood(Long ownerId, Long foodId) {
        Restaurant restaurant = requireRestaurant(ownerId);
        ensureMenuEditable(restaurant);
        FoodItem item = requireOwnedFood(restaurant, foodId);

        if (orderItemRepository.existsByFoodItemId(foodId)) {
            throw new BadRequestException("This item is referenced by existing orders and cannot be deleted. Mark it unavailable instead.");
        }
        cartItemRepository.deleteByFoodItemId(foodId);
        favoriteRepository.deleteByFoodItemId(foodId);
        foodItemRepository.delete(item);
    }

    private void applyFoodFields(FoodItem item, RestaurantDtos.FoodItemRequest req) {
        item.setName(req.name().trim());
        item.setDescription(req.description() != null ? req.description().trim() : null);
        item.setPrice(req.price().setScale(2, RoundingMode.HALF_UP));
        item.setImageUrl(req.imageUrl() != null ? req.imageUrl().trim() : null);
    }

    private FoodCategory resolveFoodCategory(String name) {
        String categoryName = name.trim();
        return foodCategoryRepository.findByNameIgnoreCase(categoryName)
                .orElseGet(() -> foodCategoryRepository.save(new FoodCategory(categoryName)));
    }

    private void ensureMenuEditable(Restaurant restaurant) {
        if (restaurant.getStatus() == RestaurantStatus.SUSPENDED || restaurant.getStatus() == RestaurantStatus.REJECTED) {
            throw new BadRequestException("Your restaurant is not active, so the menu cannot be modified.");
        }
    }

    // ---------------- Order management ----------------

    @Transactional(readOnly = true)
    public List<OrderDtos.OrderResponse> listOrders(Long ownerId, OrderStatus status) {
        Restaurant restaurant = requireRestaurant(ownerId);
        List<Order> orders = status != null
                ? orderRepository.findByRestaurantIdAndStatusOrderByOrderDateDesc(restaurant.getId(), status)
                : orderRepository.findByRestaurantIdOrderByOrderDateDesc(restaurant.getId());
        return orders.stream().map(orderService::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public OrderDtos.OrderResponse getOrder(Long ownerId, Long orderId) {
        Restaurant restaurant = requireRestaurant(ownerId);
        Order order = orderRepository.findDetailedById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found."));
        ensureOwnsOrder(restaurant, order);
        return orderService.toResponse(order);
    }

    @Transactional
    public OrderDtos.OrderResponse acceptOrder(Long ownerId, Long orderId) {
        Restaurant restaurant = requireRestaurant(ownerId);
        Order order = loadOrderForUpdate(orderId, restaurant);

        if (order.getStatus() != OrderStatus.PENDING) {
            throw new BadRequestException("Only pending orders can be accepted (current status: " + order.getStatus() + ").");
        }
        orderService.changeStatus(order, OrderStatus.CONFIRMED, "Restaurant accepted the order", restaurant.getOwner());
        orderRepository.save(order);
        return orderService.toResponse(order);
    }

    @Transactional
    public OrderDtos.OrderResponse rejectOrder(Long ownerId, Long orderId, OrderDtos.RejectOrderRequest req) {
        Restaurant restaurant = requireRestaurant(ownerId);
        Order order = loadOrderForUpdate(orderId, restaurant);

        if (order.getStatus() != OrderStatus.PENDING) {
            throw new BadRequestException("Only pending orders can be rejected (current status: " + order.getStatus() + ").");
        }
        String reason = req.reason().trim();
        order.setRejectionReason(reason);
        if (order.getPaymentStatus() == PaymentStatus.PAID) {
            order.setPaymentStatus(PaymentStatus.REFUNDED);
        }
        orderService.changeStatus(order, OrderStatus.REJECTED, "Rejected by restaurant: " + reason, restaurant.getOwner());
        orderRepository.save(order);
        return orderService.toResponse(order);
    }

    @Transactional
    public OrderDtos.OrderResponse updateOrderStatus(Long ownerId, Long orderId, OrderDtos.UpdateOrderStatusRequest req) {
        Restaurant restaurant = requireRestaurant(ownerId);
        Order order = loadOrderForUpdate(orderId, restaurant);

        OrderStatus target = req.status();
        if (target != OrderStatus.PREPARING && target != OrderStatus.READY_FOR_PICKUP) {
            throw new BadRequestException("Restaurants can only move orders to PREPARING or READY_FOR_PICKUP.");
        }
        String note = req.note() != null && !req.note().isBlank()
                ? req.note().trim()
                : (target == OrderStatus.PREPARING ? "Restaurant started preparing the order" : "Order is ready for pickup");

        orderService.changeStatus(order, target, note, restaurant.getOwner());
        orderRepository.save(order);
        return orderService.toResponse(order);
    }

    private Order loadOrderForUpdate(Long orderId, Restaurant restaurant) {
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found."));
        ensureOwnsOrder(restaurant, order);
        return order;
    }

    private void ensureOwnsOrder(Restaurant restaurant, Order order) {
        if (!order.getRestaurant().getId().equals(restaurant.getId())) {
            throw new ForbiddenException("You do not have access to another restaurant's orders.");
        }
    }

    // ---------------- Reports ----------------

    @Transactional(readOnly = true)
    public OwnerDtos.OwnerReportResponse reports(Long ownerId) {
        Restaurant restaurant = requireRestaurant(ownerId);
        List<Order> allOrders = orderRepository.findByRestaurantIdOrderByOrderDateDesc(restaurant.getId());
        List<Order> delivered = allOrders.stream()
                .filter(o -> o.getStatus() == OrderStatus.DELIVERED)
                .toList();

        BigDecimal totalRevenue = sumRevenue(delivered);
        LocalDate today = LocalDate.now();

        List<OwnerDtos.SalesPoint> daily = new ArrayList<>();
        for (int i = 6; i >= 0; i--) {
            LocalDate date = today.minusDays(i);
            List<Order> matching = delivered.stream()
                    .filter(o -> o.getOrderDate().toLocalDate().equals(date))
                    .toList();
            daily.add(new OwnerDtos.SalesPoint(date, matching.size(), sumRevenue(matching)));
        }

        List<OwnerDtos.SalesPoint> weekly = new ArrayList<>();
        LocalDate thisWeekStart = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        for (int i = 3; i >= 0; i--) {
            LocalDate start = thisWeekStart.minusWeeks(i);
            LocalDate end = start.plusDays(6);
            List<Order> matching = delivered.stream()
                    .filter(o -> {
                        LocalDate d = o.getOrderDate().toLocalDate();
                        return !d.isBefore(start) && !d.isAfter(end);
                    })
                    .toList();
            weekly.add(new OwnerDtos.SalesPoint(start, matching.size(), sumRevenue(matching)));
        }

        List<OwnerDtos.SalesPoint> monthly = new ArrayList<>();
        YearMonth thisMonth = YearMonth.from(today);
        for (int i = 5; i >= 0; i--) {
            YearMonth month = thisMonth.minusMonths(i);
            List<Order> matching = delivered.stream()
                    .filter(o -> YearMonth.from(o.getOrderDate()).equals(month))
                    .toList();
            monthly.add(new OwnerDtos.SalesPoint(month.atDay(1), matching.size(), sumRevenue(matching)));
        }

        Map<String, Long> quantities = new HashMap<>();
        Map<String, BigDecimal> revenues = new HashMap<>();
        for (Order order : delivered) {
            for (OrderItem item : order.getItems()) {
                quantities.merge(item.getFoodName(), (long) item.getQuantity(), Long::sum);
                revenues.merge(item.getFoodName(), item.getLineTotal(), BigDecimal::add);
            }
        }
        List<OwnerDtos.TopItemResponse> topItems = quantities.entrySet().stream()
                .sorted(Comparator.comparing((Map.Entry<String, Long> e) -> e.getValue()).reversed())
                .limit(5)
                .map(e -> new OwnerDtos.TopItemResponse(
                        e.getKey(),
                        e.getValue(),
                        revenues.getOrDefault(e.getKey(), BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP)))
                .toList();

        return new OwnerDtos.OwnerReportResponse(delivered.size(), totalRevenue, daily, weekly, monthly, topItems);
    }

    private BigDecimal sumRevenue(List<Order> orders) {
        return orders.stream()
                .map(Order::getTotalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);
    }

    // ---------------- Helpers ----------------

    private Restaurant requireRestaurant(Long ownerId) {
        return restaurantRepository.findByOwnerId(ownerId)
                .orElseThrow(() -> new ResourceNotFoundException("Restaurant profile not found for this account."));
    }

    private FoodItem requireOwnedFood(Restaurant restaurant, Long foodId) {
        FoodItem food = foodItemRepository.findById(foodId)
                .orElseThrow(() -> new ResourceNotFoundException("Food item not found."));
        if (!food.getRestaurant().getId().equals(restaurant.getId())) {
            throw new ForbiddenException("You cannot manage another restaurant's menu.");
        }
        return food;
    }
}
