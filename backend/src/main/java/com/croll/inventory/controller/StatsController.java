package com.croll.inventory.controller;

import com.croll.inventory.dto.StatsResponseDto;
import com.croll.inventory.service.StatsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/stats")
@RequiredArgsConstructor
@Tag(name = "Estadísticas y KPIs", description = "Métricas en tiempo real para el Dashboard ejecutivo")
public class StatsController {

    private final StatsService statsService;

    @GetMapping("/dashboard")
    @Operation(summary = "Obtener resumen de KPIs en tiempo real (pesos, conteos, alertas, valores)")
    public ResponseEntity<StatsResponseDto> getDashboardStats() {
        return ResponseEntity.ok(statsService.getDashboardStats());
    }
}
