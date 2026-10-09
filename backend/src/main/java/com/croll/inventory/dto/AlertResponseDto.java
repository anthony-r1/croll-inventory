package com.croll.inventory.dto;

import com.croll.inventory.model.AlertSeverity;
import lombok.*;
import java.time.OffsetDateTime;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AlertResponseDto {
    private UUID id;
    private UUID productId;
    private String productSku;
    private String productName;
    private String alertType;
    private AlertSeverity severity;
    private String title;
    private String message;
    private Boolean isResolved;
    private OffsetDateTime resolvedAt;
    private OffsetDateTime createdAt;
}
