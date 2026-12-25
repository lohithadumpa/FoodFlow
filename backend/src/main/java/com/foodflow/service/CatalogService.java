package com.foodflow.service;

import com.foodflow.dto.RestaurantDtos;
import com.foodflow.entity.FoodItem;
import com.foodflow.entity.Restaurant;
import com.foodflow.enums.RestaurantStatus;
import com.foodflow.exception.ResourceNotFoundException;
import com.foodflow.mapper.EntityMapper;
import com.foodflow.repository.FoodCategoryRepository;
import com.foodflow.repository.FoodItemRepository;
import com.foodflow.repository.RestaurantCategoryRepository;
import com.foodflow.repository.RestaurantRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;
import java.util.Locale;

/**
 * Public, read-only catalog browsing (home page, restaurant listing, food search).
 * Only APPROVED restaurants are visible here.
 */
@Service
public class CatalogService {

    private final RestaurantRepository restaurantRepository;
    private final FoodItemRepository foodItemRepository;
    private final FoodCategoryRepository foodCategoryRepository;
    private final RestaurantCategoryRepository restaurantCategoryRepository;
    private final EntityMapper mapper;

    public CatalogService(RestaurantRepository restaurantRepository,
                          FoodItemRepository foodItemRepository,
                          FoodCategoryRepository foodCategoryRepository,
                          RestaurantCategoryRepository restaurantCategoryRepository,
                          EntityMapper mapper) {
        this.restaurantRepository = restaurantRepository;
        this.foodItemRepository = foodItemRepository;
        this.foodCategoryRepository = foodCategoryRepository;
        this.restaurantCategoryRepository = restaurantCategoryRepository;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public List<RestaurantDtos.RestaurantSummary> listRestaurants(String search, String category, String sort) {
        List<Restaurant> restaurants = restaurantRepository.findByStatusOrderByAvgRatingDesc(RestaurantStatus.APPROVED);

        String q = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);
        String cat = category == null ? "" : category.trim();

        List<Restaurant> filtered = restaurants.stream()
                .filter(r -> q.isEmpty()
                        || contains(r.getName(), q)
                        || contains(r.getCuisine(), q)
                        || contains(r.getCity(), q)
                        || contains(r.getDescription(), q))
                .filter(r -> cat.isEmpty()
                        || (r.getCategory() != null && r.getCategory().getName().equalsIgnoreCase(cat)))
                .toList();

        Comparator<Restaurant> comparator = switch (sort == null ? "" : sort.toLowerCase(Locale.ROOT)) {
            case "deliverytime", "delivery_time", "fastest" ->
                    Comparator.comparingInt(Restaurant::getDeliveryTimeMinutes);
            case "name" -> Comparator.comparing(r -> r.getName().toLowerCase(Locale.ROOT));
            case "fee", "deliveryfee" -> Comparator.comparing(Restaurant::getDeliveryFee);
            default -> Comparator.comparing(Restaurant::getAvgRating).reversed();
        };

        return filtered.stream()
                .sorted(comparator)
                .map(mapper::toRestaurantSummary)
                .toList();
    }

    @Transactional(readOnly = true)
    public RestaurantDtos.RestaurantDetail getRestaurant(Long id) {
        Restaurant restaurant = restaurantRepository.findById(id)
                .filter(r -> r.getStatus() == RestaurantStatus.APPROVED)
                .orElseThrow(() -> new ResourceNotFoundException("Restaurant not found."));

        List<FoodItem> foods = foodItemRepository.findByRestaurantIdOrderByNameAsc(id);
        List<RestaurantDtos.FoodItemResponse> menu = foods.stream().map(mapper::toFoodItemResponse).toList();
        List<String> menuCategories = foods.stream()
                .map(f -> f.getCategory().getName())
                .distinct()
                .sorted()
                .toList();

        return new RestaurantDtos.RestaurantDetail(mapper.toRestaurantSummary(restaurant), menu, menuCategories);
    }

    @Transactional(readOnly = true)
    public List<RestaurantDtos.FoodItemResponse> searchFoods(String search, String category, Long restaurantId) {
        List<FoodItem> foods = foodItemRepository
                .findByAvailableTrueAndRestaurantStatusOrderByNameAsc(RestaurantStatus.APPROVED);

        String q = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);
        String cat = category == null ? "" : category.trim();

        return foods.stream()
                .filter(f -> restaurantId == null || f.getRestaurant().getId().equals(restaurantId))
                .filter(f -> cat.isEmpty() || f.getCategory().getName().equalsIgnoreCase(cat))
                .filter(f -> q.isEmpty()
                        || contains(f.getName(), q)
                        || contains(f.getDescription(), q)
                        || contains(f.getCategory().getName(), q)
                        || contains(f.getRestaurant().getName(), q))
                .map(mapper::toFoodItemResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public RestaurantDtos.FoodItemResponse getFood(Long id) {
        FoodItem food = foodItemRepository.findById(id)
                .filter(FoodItem::isAvailable)
                .filter(f -> f.getRestaurant().getStatus() == RestaurantStatus.APPROVED)
                .orElseThrow(() -> new ResourceNotFoundException("Food item not found."));
        return mapper.toFoodItemResponse(food);
    }

    @Transactional(readOnly = true)
    public List<RestaurantDtos.CategoryResponse> listFoodCategories() {
        return foodCategoryRepository.findAll().stream()
                .sorted(Comparator.comparing(c -> c.getName().toLowerCase(Locale.ROOT)))
                .map(mapper::toCategoryResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<RestaurantDtos.CategoryResponse> listRestaurantCategories() {
        return restaurantCategoryRepository.findAll().stream()
                .sorted(Comparator.comparing(c -> c.getName().toLowerCase(Locale.ROOT)))
                .map(mapper::toCategoryResponse)
                .toList();
    }

    private boolean contains(String value, String query) {
        return value != null && value.toLowerCase(Locale.ROOT).contains(query);
    }
}