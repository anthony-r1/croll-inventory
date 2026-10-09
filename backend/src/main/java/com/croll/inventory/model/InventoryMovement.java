package com.croll.inventory.model;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "inventory_movements")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InventoryMovement {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;

    @Enumerated(EnumType.STRING)
    @Column(name = "movement_type", nullable = false, length = 20)
    private MovementType movementType;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Column(nullable = false)
    private Integer quantity;

    @Column(name = "unit_weight_kg", precision = 10, scale = 3, nullable = false)
    private BigDecimal unitWeightKg;

    @Column(name = "previous_stock", nullable = false)
    private Integer previousStock;

    @Column(name = "resulting_stock", nullable = false)
    private Integer resultingStock;

    @Column(name = "scanned_barcode", length = 100)
    private String scannedBarcode;

    @Column(name = "reference_guide", length = 100)
    private String referenceGuide;

    @Column(length = 150)
    private String destination;

    @Column(length = 150)
    private String origin;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "created_at")
    @Builder.Default
    private OffsetDateTime createdAt = OffsetDateTime.now();

    public BigDecimal getTotalWeightKg() {
        if (unitWeightKg == null || quantity == null) return BigDecimal.ZERO;
        return unitWeightKg.multiply(BigDecimal.valueOf(quantity));
    }
}
