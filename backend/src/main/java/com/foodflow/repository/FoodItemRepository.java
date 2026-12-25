package com.foodflow.repository;

import com.foodflow.entity.FoodItem;
import com.foodflow.enums.RestaurantStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FoodItemRepository extends JpaRepository<FoodItem, Long> {
    List<FoodItem> findByRestaurantIdOrderByNameAsc(Long restaurantId);
    Optional<FoodItem> findByIdAndRestaurantId(Long id, Long restaurantId);
    List<FoodItem> findByAvailableTrueAndRestaurantStatusOrderByNameAsc(RestaurantStatus status);
    boolean existsByCategoryId(Long categoryId);
    long countByRestaurantId(Long restaurantId);
}