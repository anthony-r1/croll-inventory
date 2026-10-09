package com.croll.inventory.repository;

import com.croll.inventory.model.InventoryMovement;
import com.croll.inventory.model.MovementType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@Repository
public interface MovementRepository extends JpaRepository<InventoryMovement, UUID> {

    List<InventoryMovement> findByProductIdOrderByCreatedAtDesc(UUID productId);

    List<InventoryMovement> findTop50ByOrderByCreatedAtDesc();

    List<InventoryMovement> findByMovementTypeOrderByCreatedAtDesc(MovementType movementType);

    @Query("SELECT m FROM InventoryMovement m WHERE m.createdAt >= :startDate AND m.createdAt <= :endDate ORDER BY m.createdAt DESC")
    List<InventoryMovement> findMovementsInRange(@Param("startDate") OffsetDateTime startDate, @Param("endDate") OffsetDateTime endDate);

    @Query("SELECT COUNT(m) FROM InventoryMovement m WHERE m.movementType = :type AND m.createdAt >= :since")
    long countMovementsByTypeSince(@Param("type") MovementType type, @Param("since") OffsetDateTime since);
}
