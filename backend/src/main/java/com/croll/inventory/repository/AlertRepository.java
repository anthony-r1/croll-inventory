package com.croll.inventory.repository;

import com.croll.inventory.model.Alert;
import com.croll.inventory.model.AlertSeverity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface AlertRepository extends JpaRepository<Alert, UUID> {

    List<Alert> findByIsResolvedFalseOrderByCreatedAtDesc();

    List<Alert> findByIsResolvedFalseAndSeverity(AlertSeverity severity);

    long countByIsResolvedFalse();

    long countByIsResolvedFalseAndSeverity(AlertSeverity severity);
}
