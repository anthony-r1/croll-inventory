package com.croll.inventory.dto;

import com.croll.inventory.model.MovementType;
import lombok.*;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MovementResponseDto {
    private UUID id;
    private MovementType movementType;
    private UUID productId;
    private String productSku;
    private String productName;
    private String scannedBarcode;
    private Integer quantity;
    private BigDecimal unitWeightKg;
    private BigDecimal totalWeightKg;
    private Integer previousStock;
    private Integer resultingStock;
    private String referenceGuide;
    private String destination;
    private String origin;
    private String notes;
    private OffsetDateTime createdAt;
}
