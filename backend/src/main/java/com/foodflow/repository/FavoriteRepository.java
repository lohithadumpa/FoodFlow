package com.foodflow.repository;

import com.foodflow.entity.Favorite;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FavoriteRepository extends JpaRepository<Favorite, Long> {
    List<Favorite> findByUserIdOrderByIdDesc(Long userId);
    Optional<Favorite> findByUserIdAndFoodItemId(Long userId, Long foodItemId);
    boolean existsByUserIdAndFoodItemId(Long userId, Long foodItemId);
    void deleteByFoodItemId(Long foodItemId);
}