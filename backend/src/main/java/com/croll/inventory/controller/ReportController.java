package com.croll.inventory.controller;

import com.croll.inventory.service.ReportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/reports")
@RequiredArgsConstructor
@Tag(name = "Reportes y Auditoría", description = "Generación de reportes ejecutivos e inventario valorizado")
public class ReportController {

    private final ReportService reportService;

    @GetMapping("/inventory-valuation")
    @Operation(summary = "Obtener reporte consolidado de inventario valorizado")
    public ResponseEntity<Map<String, Object>> getInventoryValuationReport() {
        return ResponseEntity.ok(reportService.generateValuedInventoryReport());
    }

    @GetMapping("/kardex")
    @Operation(summary = "Obtener reporte consolidado del Kardex")
    public ResponseEntity<Map<String, Object>> getKardexReport() {
        return ResponseEntity.ok(reportService.generateKardexReport());
    }
}
