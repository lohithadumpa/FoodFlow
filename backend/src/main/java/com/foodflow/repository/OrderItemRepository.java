package com.foodflow.repository;

import com.foodflow.entity.OrderItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {
    boolean existsByFoodItemId(Long foodItemId);
    List<OrderItem> findByOrderId(Long orderId);
}