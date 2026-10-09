package com.croll.inventory.controller;

import com.croll.inventory.dto.MovementRequestDto;
import com.croll.inventory.dto.MovementResponseDto;
import com.croll.inventory.service.MovementService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/movements")
@RequiredArgsConstructor
@Tag(name = "Movimientos y Kardex", description = "Control de entradas, salidas, transferencias y registro con escáner")
public class MovementController {

    private final MovementService movementService;

    @GetMapping
    @Operation(summary = "Obtener los movimientos más recientes del Kardex")
    public ResponseEntity<List<MovementResponseDto>> getRecentMovements() {
        return ResponseEntity.ok(movementService.getRecentMovements());
    }

    @GetMapping("/product/{productId}")
    @Operation(summary = "Historial de movimientos de un producto en específico")
    public ResponseEntity<List<MovementResponseDto>> getMovementsByProduct(@PathVariable UUID productId) {
        return ResponseEntity.ok(movementService.getMovementsByProduct(productId));
    }

    @PostMapping
    @Operation(summary = "Registrar entrada, salida o ajuste mediante escaneo de código")
    public ResponseEntity<MovementResponseDto> recordMovement(@Valid @RequestBody MovementRequestDto dto) {
        return new ResponseEntity<>(movementService.recordMovement(dto), HttpStatus.CREATED);
    }
}
