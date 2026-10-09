package com.croll.inventory.service;

import com.croll.inventory.dto.AlertResponseDto;
import com.croll.inventory.exception.ResourceNotFoundException;
import com.croll.inventory.model.Alert;
import com.croll.inventory.repository.AlertRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AlertService {

    private final AlertRepository alertRepository;

    @Transactional(readOnly = true)
    public List<AlertResponseDto> getActiveAlerts() {
        return alertRepository.findByIsResolvedFalseOrderByCreatedAtDesc().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<AlertResponseDto> getAllAlerts() {
        return alertRepository.findAll().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public AlertResponseDto resolveAlert(UUID id) {
        Alert alert = alertRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Alerta no encontrada con ID: " + id));

        alert.setIsResolved(true);
        alert.setResolvedAt(OffsetDateTime.now());
        alert = alertRepository.save(alert);
        return mapToResponse(alert);
    }

    public AlertResponseDto mapToResponse(Alert alert) {
        return AlertResponseDto.builder()
                .id(alert.getId())
                .productId(alert.getProduct() != null ? alert.getProduct().getId() : null)
                .productSku(alert.getProduct() != null ? alert.getProduct().getSku() : null)
                .productName(alert.getProduct() != null ? alert.getProduct().getName() : null)
                .alertType(alert.getAlertType())
                .severity(alert.getSeverity())
                .title(alert.getTitle())
                .message(alert.getMessage())
                .isResolved(alert.getIsResolved())
                .resolvedAt(alert.getResolvedAt())
                .createdAt(alert.getCreatedAt())
                .build();
    }
}
