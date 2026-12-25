package com.foodflow.repository;

import com.foodflow.entity.Cart;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface CartRepository extends JpaRepository<Cart, Long> {

    @EntityGraph(attributePaths = {"items", "items.foodItem", "items.foodItem.restaurant", "restaurant"})
    Optional<Cart> findByCustomerId(Long customerId);
}