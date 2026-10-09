package com.croll.inventory.dto;

import com.croll.inventory.model.ProductStatus;
import lombok.*;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProductResponseDto {
    private UUID id;
    private String sku;
    private String barcode;
    private String name;
    private String description;
    private UUID categoryId;
    private String categoryName;
    private String categoryCode;
    private BigDecimal unitWeightKg;
    private BigDecimal totalWeightKg;
    private BigDecimal unitPrice;
    private BigDecimal totalValue;
    private Integer stockCurrent;
    private Integer stockMin;
    private Integer stockMax;
    private ProductStatus status;
    private String brand;
    private String model;
    private String batchNumber;
    private String imageUrl;
    private OffsetDateTime lastScannedAt;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;
}
