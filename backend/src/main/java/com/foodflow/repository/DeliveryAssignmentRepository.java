package com.foodflow.repository;

import com.foodflow.entity.DeliveryAssignment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DeliveryAssignmentRepository extends JpaRepository<DeliveryAssignment, Long> {
    Optional<DeliveryAssignment> findByOrderId(Long orderId);
    boolean existsByOrderId(Long orderId);
    List<DeliveryAssignment> findByDeliveryPartnerIdOrderByAssignedAtDesc(Long deliveryPartnerId);
}