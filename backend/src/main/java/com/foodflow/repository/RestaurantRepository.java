package com.foodflow.repository;

import com.foodflow.entity.Restaurant;
import com.foodflow.enums.RestaurantStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface RestaurantRepository extends JpaRepository<Restaurant, Long> {
    Optional<Restaurant> findByOwnerId(Long ownerId);
    List<Restaurant> findByStatusOrderByAvgRatingDesc(RestaurantStatus status);
    List<Restaurant> findByStatus(RestaurantStatus status);
    List<Restaurant> findAllByOrderByCreatedAtDesc();
    long countByStatus(RestaurantStatus status);
    boolean existsByCategoryId(Long categoryId);
}