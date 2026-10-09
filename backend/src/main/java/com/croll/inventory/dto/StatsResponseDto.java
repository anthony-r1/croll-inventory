package com.croll.inventory.dto;

import lombok.*;
import java.math.BigDecimal;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StatsResponseDto {
    private long totalProducts;
    private long totalCategories;
    private BigDecimal totalInventoryValue;
    private BigDecimal totalWeightStoredKg;
    private BigDecimal totalWeightStoredTons;
    private long lowStockCount;
    private long outOfStockCount;
    private long activeAlertsCount;
    private long criticalAlertsCount;
    private long inboundsToday;
    private long outboundsToday;
    private Map<String, Long> stockByCategory;
    private Map<String, BigDecimal> weightByCategory;
}
