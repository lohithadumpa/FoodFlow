package com.foodflow.repository;

import com.foodflow.entity.CartItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface CartItemRepository extends JpaRepository<CartItem, Long> {
    Optional<CartItem> findByCartIdAndFoodItemId(Long cartId, Long foodItemId);
    Optional<CartItem> findByIdAndCartCustomerId(Long id, Long customerId);
    boolean existsByFoodItemId(Long foodItemId);
    void deleteByFoodItemId(Long foodItemId);
}