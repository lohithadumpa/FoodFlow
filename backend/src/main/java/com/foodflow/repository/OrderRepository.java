package com.foodflow.repository;

import com.foodflow.entity.Order;
import com.foodflow.enums.OrderStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {

    List<Order> findByCustomerIdOrderByOrderDateDesc(Long customerId);

    List<Order> findByRestaurantIdOrderByOrderDateDesc(Long restaurantId);

    List<Order> findByRestaurantIdAndStatusOrderByOrderDateDesc(Long restaurantId, OrderStatus status);

    List<Order> findAllByOrderByOrderDateDesc();

    List<Order> findByStatusOrderByOrderDateDesc(OrderStatus status);

    List<Order> findByStatusAndDeliveryPartnerIsNullOrderByOrderDateAsc(OrderStatus status);

    List<Order> findByDeliveryPartnerIdAndStatusInOrderByOrderDateDesc(Long deliveryPartnerId, Collection<OrderStatus> statuses);

    List<Order> findByDeliveryPartnerIdAndStatusOrderByOrderDateDesc(Long deliveryPartnerId, OrderStatus status);

    long countByRestaurantId(Long restaurantId);

    long countByRestaurantIdAndStatus(Long restaurantId, OrderStatus status);

    long countByStatus(OrderStatus status);

    long countByCustomerId(Long customerId);

    @Query("select coalesce(sum(o.totalAmount), 0) from Order o where o.restaurant.id = :restaurantId and o.status = com.foodflow.enums.OrderStatus.DELIVERED")
    BigDecimal sumDeliveredRevenueByRestaurant(@Param("restaurantId") Long restaurantId);

    @Query("select coalesce(sum(o.totalAmount), 0) from Order o where o.status = com.foodflow.enums.OrderStatus.DELIVERED")
    BigDecimal sumDeliveredRevenue();

    @Query("select o from Order o where o.id = :id")
    Optional<Order> findDetailedById(@Param("id") Long id);

    /**
     * Row-level lock used while assigning deliveries / changing status to prevent race conditions.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from Order o where o.id = :id")
    Optional<Order> findByIdForUpdate(@Param("id") Long id);
}