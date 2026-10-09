package com.croll.inventory.service;

import com.croll.inventory.dto.MovementResponseDto;
import com.croll.inventory.dto.ProductResponseDto;
import com.croll.inventory.model.MovementType;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class ReportService {

    private final ProductService productService;
    private final MovementService movementService;

    @Transactional(readOnly = true)
    public Map<String, Object> generateValuedInventoryReport() {
        List<ProductResponseDto> products = productService.getAllProducts();
        
        BigDecimal totalValuation = products.stream()
                .map(ProductResponseDto::getTotalValue)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalWeight = products.stream()
                .map(ProductResponseDto::getTotalWeightKg)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Object> report = new HashMap<>();
        report.put("reportTitle", "Reporte Oficial de Inventario Valorizado - Inventarios Croll");
        report.put("generatedAt", OffsetDateTime.now());
        report.put("totalItemsCount", products.size());
        report.put("totalValuationUSD", totalValuation);
        report.put("totalWeightKg", totalWeight);
        report.put("products", products);
        return report;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> generateKardexReport() {
        List<MovementResponseDto> movements = movementService.getRecentMovements();

        long inbounds = movements.stream().filter(m -> m.getMovementType() == MovementType.INBOUND).count();
        long outbounds = movements.stream().filter(m -> m.getMovementType() == MovementType.OUTBOUND).count();

        Map<String, Object> report = new HashMap<>();
        report.put("reportTitle", "Kardex General de Entradas y Salidas - Inventarios Croll");
        report.put("generatedAt", OffsetDateTime.now());
        report.put("totalMovements", movements.size());
        report.put("totalInbounds", inbounds);
        report.put("totalOutbounds", outbounds);
        report.put("movements", movements);
        return report;
    }
}
