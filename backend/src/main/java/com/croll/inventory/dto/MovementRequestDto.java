package com.croll.inventory.dto;

import com.croll.inventory.model.MovementType;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MovementRequestDto {

    @NotBlank(message = "El código de barras o SKU es requerido")
    private String barcodeOrSku;

    @NotNull(message = "El tipo de movimiento es obligatorio (INBOUND, OUTBOUND, ADJUSTMENT, TRANSFER)")
    private MovementType movementType;

    @NotNull(message = "La cantidad es requerida")
    @Min(value = 1, message = "La cantidad debe ser como mínimo 1")
    private Integer quantity;

    private String referenceGuide;
    private String destination;
    private String origin;
    private String notes;
}
