package com.foodflow.repository;

import com.foodflow.entity.RestaurantCategory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface RestaurantCategoryRepository extends JpaRepository<RestaurantCategory, Long> {
    Optional<RestaurantCategory> findByNameIgnoreCase(String name);
}