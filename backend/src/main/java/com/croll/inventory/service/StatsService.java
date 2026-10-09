package com.croll.inventory.service;

import com.croll.inventory.dto.StatsResponseDto;
import com.croll.inventory.model.AlertSeverity;
import com.croll.inventory.model.MovementType;
import com.croll.inventory.model.Product;
import com.croll.inventory.model.ProductStatus;
import com.croll.inventory.repository.AlertRepository;
import com.croll.inventory.repository.CategoryRepository;
import com.croll.inventory.repository.MovementRepository;
import com.croll.inventory.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.OffsetDateTime;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class StatsService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final MovementRepository movementRepository;
    private final AlertRepository alertRepository;

    @Transactional(readOnly = true)
    public StatsResponseDto getDashboardStats() {
        List<Product> products = productRepository.findAll();

        long totalProducts = products.size();
        long totalCategories = categoryRepository.count();
        BigDecimal totalValue = BigDecimal.ZERO;
        BigDecimal totalWeightKg = BigDecimal.ZERO;
        long lowStockCount = 0;
        long outOfStockCount = 0;

        Map<String, Long> stockByCategory = new HashMap<>();
        Map<String, BigDecimal> weightByCategory = new HashMap<>();

        for (Product p : products) {
            BigDecimal pValue = p.getUnitPrice().multiply(BigDecimal.valueOf(p.getStockCurrent()));
            BigDecimal pWeight = p.getUnitWeightKg().multiply(BigDecimal.valueOf(p.getStockCurrent()));

            totalValue = totalValue.add(pValue);
            totalWeightKg = totalWeightKg.add(pWeight);

            if (p.getStatus() == ProductStatus.LOW_STOCK) {
                lowStockCount++;
            } else if (p.getStatus() == ProductStatus.OUT_OF_STOCK) {
                outOfStockCount++;
            }

            String catName = p.getCategory() != null ? p.getCategory().getName() : "Sin Categoría";
            stockByCategory.put(catName, stockByCategory.getOrDefault(catName, 0L) + p.getStockCurrent());
            weightByCategory.put(catName, weightByCategory.getOrDefault(catName, BigDecimal.ZERO).add(pWeight));
        }

        BigDecimal totalWeightTons = totalWeightKg.divide(BigDecimal.valueOf(1000), 3, RoundingMode.HALF_UP);

        long activeAlerts = alertRepository.countByIsResolvedFalse();
        long criticalAlerts = alertRepository.countByIsResolvedFalseAndSeverity(AlertSeverity.CRITICAL);

        OffsetDateTime startOfToday = OffsetDateTime.now().truncatedTo(ChronoUnit.DAYS);
        long inboundsToday = movementRepository.countMovementsByTypeSince(MovementType.INBOUND, startOfToday);
        long outboundsToday = movementRepository.countMovementsByTypeSince(MovementType.OUTBOUND, startOfToday);

        return StatsResponseDto.builder()
                .totalProducts(totalProducts)
                .totalCategories(totalCategories)
                .totalInventoryValue(totalValue)
                .totalWeightStoredKg(totalWeightKg)
                .totalWeightStoredTons(totalWeightTons)
                .lowStockCount(lowStockCount)
                .outOfStockCount(outOfStockCount)
                .activeAlertsCount(activeAlerts)
                .criticalAlertsCount(criticalAlerts)
                .inboundsToday(inboundsToday)
                .outboundsToday(outboundsToday)
                .stockByCategory(stockByCategory)
                .weightByCategory(weightByCategory)
                .build();
    }
}
