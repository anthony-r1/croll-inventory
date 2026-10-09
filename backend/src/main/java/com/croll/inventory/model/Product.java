package com.croll.inventory.model;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "products")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;

    @Column(nullable = false, unique = true, length = 60)
    private String sku;

    @Column(nullable = false, unique = true, length = 100)
    private String barcode;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(columnDefinition = "TEXT")
    private String description;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "category_id", nullable = false)
    private Category category;

    @Column(name = "unit_weight_kg", precision = 10, scale = 3, nullable = false)
    @Builder.Default
    private BigDecimal unitWeightKg = BigDecimal.valueOf(1.000);

    @Column(name = "unit_price", precision = 12, scale = 2, nullable = false)
    @Builder.Default
    private BigDecimal unitPrice = BigDecimal.ZERO;

    @Column(name = "stock_current", nullable = false)
    @Builder.Default
    private Integer stockCurrent = 0;

    @Column(name = "stock_min", nullable = false)
    @Builder.Default
    private Integer stockMin = 5;

    @Column(name = "stock_max", nullable = false)
    @Builder.Default
    private Integer stockMax = 1000;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    @Builder.Default
    private ProductStatus status = ProductStatus.IN_STOCK;

    @Column(length = 100)
    private String brand;

    @Column(length = 100)
    private String model;

    @Column(name = "batch_number", length = 100)
    private String batchNumber;

    @Column(name = "image_url", length = 500)
    private String imageUrl;

    @Column(name = "last_scanned_at")
    private OffsetDateTime lastScannedAt;

    @Column(name = "created_at")
    @Builder.Default
    private OffsetDateTime createdAt = OffsetDateTime.now();

    @Column(name = "updated_at")
    @Builder.Default
    private OffsetDateTime updatedAt = OffsetDateTime.now();

    @PrePersist
    @PreUpdate
    public void calculateStatus() {
        if (this.stockCurrent == null || this.stockCurrent <= 0) {
            this.status = ProductStatus.OUT_OF_STOCK;
        } else if (this.stockMin != null && this.stockCurrent <= this.stockMin) {
            this.status = ProductStatus.LOW_STOCK;
        } else if (this.stockMax != null && this.stockCurrent > this.stockMax) {
            this.status = ProductStatus.OVERSTOCKED;
        } else {
            this.status = ProductStatus.IN_STOCK;
        }
        this.updatedAt = OffsetDateTime.now();
    }
}
