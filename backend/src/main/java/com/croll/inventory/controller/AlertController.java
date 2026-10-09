package com.croll.inventory.controller;

import com.croll.inventory.dto.AlertResponseDto;
import com.croll.inventory.service.AlertService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/alerts")
@RequiredArgsConstructor
@Tag(name = "Alertas y Notificaciones", description = "Monitoreo de stock crítico, agotados y excesos")
public class AlertController {

    private final AlertService alertService;

    @GetMapping
    @Operation(summary = "Obtener todas las alertas activas no resueltas")
    public ResponseEntity<List<AlertResponseDto>> getActiveAlerts() {
        return ResponseEntity.ok(alertService.getActiveAlerts());
    }

    @PatchMapping("/{id}/resolve")
    @Operation(summary = "Marcar una alerta como atendida / resuelta")
    public ResponseEntity<AlertResponseDto> resolveAlert(@PathVariable UUID id) {
        return ResponseEntity.ok(alertService.resolveAlert(id));
    }
}
