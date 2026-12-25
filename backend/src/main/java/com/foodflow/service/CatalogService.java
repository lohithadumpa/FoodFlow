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
import java.util.stream.Collectors;
import java.util.stream.Stream;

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

        String cat = category == null ? "" : category.trim();

        List<Restaurant> filtered = restaurants.stream()
                .filter(r -> matchesSearch(search,
                        r.getName(), r.getCuisine(), r.getCity(), r.getDescription()))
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

        String cat = category == null ? "" : category.trim();
        String query = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);

        return foods.stream()
                .filter(f -> restaurantId == null || f.getRestaurant().getId().equals(restaurantId))
                .filter(f -> cat.isEmpty() || f.getCategory().getName().equalsIgnoreCase(cat))
                .filter(f -> matchesSearch(search,
                        f.getName(), f.getDescription(), f.getCategory().getName(),
                        f.getRestaurant().getName()))
                .sorted(Comparator
                        .comparingInt((FoodItem f) -> -relevanceScore(query,
                                f.getName(), f.getDescription(), f.getCategory().getName(),
                                f.getRestaurant().getName()))
                        .thenComparing(FoodItem::getName, String.CASE_INSENSITIVE_ORDER))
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

    /**
     * Ranks dishes whose name matches the query above matches that only appear
     * in the category, description or restaurant name.
     */
    private int relevanceScore(String query, String name, String description, String category, String restaurantName) {
        if (query.isEmpty()) {
            return 0;
        }
        String n = lower(name);
        String d = lower(description);
        String c = lower(category);
        String r = lower(restaurantName);
        int score = n.contains(query) ? 100 : 0;
        for (String term : query.split("\\s+")) {
            if (n.contains(term)) score += 10;
            if (c.contains(term)) score += 4;
            if (d.contains(term)) score += 2;
            if (r.contains(term)) score += 1;
        }
        return score;
    }

    private String lower(String value) {
        return value == null ? "" : value.toLowerCase(Locale.ROOT);
    }

    /**
     * Multi-word search: every whitespace-separated term must appear in at least
     * one searchable field. For example "Chicken Biryani" matches
     * "Hyderabadi Chicken Dum Biryani" even though the words are not adjacent.
     */
    private boolean matchesSearch(String query, String... fields) {
        if (query == null || query.isBlank()) {
            return true;
        }
        String haystack = Stream.of(fields)
                .filter(value -> value != null && !value.isBlank())
                .collect(Collectors.joining(" "))
                .toLowerCase(Locale.ROOT);
        String[] terms = query.trim().toLowerCase(Locale.ROOT).split("\\s+");
        for (String term : terms) {
            if (!haystack.contains(term)) {
                return false;
            }
        }
        return true;
    }
}