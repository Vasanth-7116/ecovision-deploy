package com.ecovision.domain.metrics.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import java.math.BigDecimal;

public record TelemetryIngestRequest(
        @NotNull @PositiveOrZero BigDecimal powerKw,
        @NotNull @PositiveOrZero BigDecimal waterFlowLpm,
        @NotNull @PositiveOrZero BigDecimal hvacLoadPct,
        @NotNull @PositiveOrZero BigDecimal wasteKg,
        int activeSensors
) {}
