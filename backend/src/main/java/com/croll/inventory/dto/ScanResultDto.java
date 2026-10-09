package com.croll.inventory.dto;

import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ScanResultDto {
    private boolean success;
    private String scannedBarcode;
    private String message;
    private ProductResponseDto product;
    private String recommendedAction;
}
