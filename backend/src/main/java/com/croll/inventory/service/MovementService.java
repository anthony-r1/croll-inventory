package com.croll.inventory.service;

import com.croll.inventory.dto.MovementRequestDto;
import com.croll.inventory.dto.MovementResponseDto;
import com.croll.inventory.exception.InventoryOperationException;
import com.croll.inventory.exception.ResourceNotFoundException;
import com.croll.inventory.model.*;
import com.croll.inventory.repository.AlertRepository;
import com.croll.inventory.repository.MovementRepository;
import com.croll.inventory.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class MovementService {

    private final MovementRepository movementRepository;
    private final ProductRepository productRepository;
    private final AlertRepository alertRepository;

    @Transactional(readOnly = true)
    public List<MovementResponseDto> getRecentMovements() {
        return movementRepository.findTop50ByOrderByCreatedAtDesc().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<MovementResponseDto> getMovementsByProduct(UUID productId) {
        return movementRepository.findByProductIdOrderByCreatedAtDesc(productId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public MovementResponseDto recordMovement(MovementRequestDto dto) {
        String code = dto.getBarcodeOrSku().trim();
        Optional<Product> productOpt = productRepository.findByBarcode(code);
        if (productOpt.isEmpty()) {
            productOpt = productRepository.findBySku(code);
        }

        Product product = productOpt.orElseThrow(() ->
                new ResourceNotFoundException("No se encontró ningún producto con el código/código de barras: " + code));

        int previousStock = product.getStockCurrent();
        int resultingStock;

        if (dto.getMovementType() == MovementType.INBOUND) {
            resultingStock = previousStock + dto.getQuantity();
        } else if (dto.getMovementType() == MovementType.OUTBOUND) {
            if (previousStock < dto.getQuantity()) {
                throw new InventoryOperationException("Stock insuficiente para salida. Stock actual: " +
                        previousStock + ", Solicitado: " + dto.getQuantity());
            }
            resultingStock = previousStock - dto.getQuantity();
        } else if (dto.getMovementType() == MovementType.ADJUSTMENT) {
            resultingStock = dto.getQuantity();
        } else {
            resultingStock = previousStock;
        }

        // Actualizar stock del producto
        product.setStockCurrent(resultingStock);
        product.setLastScannedAt(OffsetDateTime.now());
        product.calculateStatus();
        productRepository.save(product);

        // Crear registro de movimiento
        InventoryMovement movement = InventoryMovement.builder()
                .movementType(dto.getMovementType())
                .product(product)
                .quantity(dto.getQuantity())
                .unitWeightKg(product.getUnitWeightKg())
                .previousStock(previousStock)
                .resultingStock(resultingStock)
                .scannedBarcode(product.getBarcode())
                .referenceGuide(dto.getReferenceGuide())
                .destination(dto.getDestination())
                .origin(dto.getOrigin())
                .notes(dto.getNotes())
                .build();

        movement = movementRepository.save(movement);

        // Generar alertas automáticas si es necesario
        checkAndCreateAlerts(product, resultingStock);

        return mapToResponse(movement);
    }

    private void checkAndCreateAlerts(Product product, int currentStock) {
        if (currentStock == 0) {
            Alert alert = Alert.builder()
                    .product(product)
                    .alertType("STOCK_OUT")
                    .severity(AlertSeverity.CRITICAL)
                    .title("¡PRODUCTO AGOTADO! - " + product.getName())
                    .message("El producto SKU " + product.getSku() + " ha llegado a CERO existencias tras la última salida. Reabastecimiento urgente requerido.")
                    .build();
            alertRepository.save(alert);
        } else if (currentStock <= product.getStockMin()) {
            Alert alert = Alert.builder()
                    .product(product)
                    .alertType("STOCK_CRITICAL")
                    .severity(AlertSeverity.WARNING)
                    .title("Stock Mínimo Alcanzado - " + product.getName())
                    .message("Quedan sólo " + currentStock + " unidades en almacén (Mínimo establecido: " + product.getStockMin() + ").")
                    .build();
            alertRepository.save(alert);
        }
    }

    public MovementResponseDto mapToResponse(InventoryMovement movement) {
        return MovementResponseDto.builder()
                .id(movement.getId())
                .movementType(movement.getMovementType())
                .productId(movement.getProduct().getId())
                .productSku(movement.getProduct().getSku())
                .productName(movement.getProduct().getName())
                .scannedBarcode(movement.getScannedBarcode())
                .quantity(movement.getQuantity())
                .unitWeightKg(movement.getUnitWeightKg())
                .totalWeightKg(movement.getTotalWeightKg())
                .previousStock(movement.getPreviousStock())
                .resultingStock(movement.getResultingStock())
                .referenceGuide(movement.getReferenceGuide())
                .destination(movement.getDestination())
                .origin(movement.getOrigin())
                .notes(movement.getNotes())
                .createdAt(movement.getCreatedAt())
                .build();
    }
}
