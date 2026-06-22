package com.ecovision.domain.metrics.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record MetricsTrendPoint(
        LocalDate date,
        BigDecimal energyKwh,
        BigDecimal waterLiters,
        BigDecimal wasteKg,
        BigDecimal carbonKgCo2e,
        BigDecimal sustainabilityScore
) {}
