package com.croll.inventory.dto;

import jakarta.validation.constraints.*;
import lombok.*;
import java.math.BigDecimal;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProductRequestDto {

    @NotBlank(message = "El código SKU es obligatorio")
    private String sku;

    @NotBlank(message = "El código de barras es obligatorio para el escáner")
    private String barcode;

    @NotBlank(message = "El nombre del producto es obligatorio")
    private String name;

    private String description;

    @NotNull(message = "Debe asignar una categoría")
    private UUID categoryId;

    @NotNull(message = "El peso unitario en KG es requerido")
    @DecimalMin(value = "0.001", message = "El peso unitario debe ser mayor a 0 kg")
    private BigDecimal unitWeightKg;

    @NotNull(message = "El precio unitario es obligatorio")
    @DecimalMin(value = "0.0", message = "El precio debe ser positivo")
    private BigDecimal unitPrice;

    @Min(value = 0, message = "El stock inicial no puede ser negativo")
    private Integer stockCurrent;

    @Min(value = 0, message = "El stock mínimo no puede ser negativo")
    private Integer stockMin;

    @Min(value = 1, message = "El stock máximo debe ser al menos 1")
    private Integer stockMax;

    private String brand;
    private String model;
    private String batchNumber;
    private String imageUrl;
}
