package com.croll.inventory.controller;

import com.croll.inventory.dto.ProductRequestDto;
import com.croll.inventory.dto.ProductResponseDto;
import com.croll.inventory.dto.ScanResultDto;
import com.croll.inventory.model.ProductStatus;
import com.croll.inventory.service.ProductService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/products")
@RequiredArgsConstructor
@Tag(name = "Productos", description = "Gestión de catálogo, filtrado por peso y categorías, y escaneo de códigos de barra")
public class ProductController {

    private final ProductService productService;

    @GetMapping
    @Operation(summary = "Obtener todos los productos con filtros avanzados")
    public ResponseEntity<List<ProductResponseDto>> getProducts(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) UUID categoryId,
            @RequestParam(required = false) BigDecimal minWeight,
            @RequestParam(required = false) BigDecimal maxWeight,
            @RequestParam(required = false) ProductStatus status
    ) {
        if (search != null || categoryId != null || minWeight != null || maxWeight != null || status != null) {
            return ResponseEntity.ok(productService.searchAndFilter(search, categoryId, minWeight, maxWeight, status));
        }
        return ResponseEntity.ok(productService.getAllProducts());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtener producto por su UUID")
    public ResponseEntity<ProductResponseDto> getProductById(@PathVariable UUID id) {
        return ResponseEntity.ok(productService.getProductById(id));
    }

    @GetMapping("/scan/{code}")
    @Operation(summary = "Escaneo rápido por Código de Barras o SKU")
    public ResponseEntity<ScanResultDto> scanProduct(@PathVariable String code) {
        return ResponseEntity.ok(productService.scanProduct(code));
    }

    @PostMapping
    @Operation(summary = "Registrar nuevo producto en el inventario")
    public ResponseEntity<ProductResponseDto> createProduct(@Valid @RequestBody ProductRequestDto dto) {
        return new ResponseEntity<>(productService.createProduct(dto), HttpStatus.CREATED);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Actualizar información de producto existente")
    public ResponseEntity<ProductResponseDto> updateProduct(
            @PathVariable UUID id,
            @Valid @RequestBody ProductRequestDto dto
    ) {
        return ResponseEntity.ok(productService.updateProduct(id, dto));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Eliminar producto del inventario")
    public ResponseEntity<Void> deleteProduct(@PathVariable UUID id) {
        productService.deleteProduct(id);
        return ResponseEntity.noContent().build();
    }
}
