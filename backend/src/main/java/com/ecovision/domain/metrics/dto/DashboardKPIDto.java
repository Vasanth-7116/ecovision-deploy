package com.ecovision.domain.metrics.dto;

import java.math.BigDecimal;

public record DashboardKPIDto(
        BigDecimal avgEnergyKwh,
        BigDecimal avgWaterLiters,
        BigDecimal avgWasteKg,
        BigDecimal avgCarbonKgCo2e,
        BigDecimal avgSustainabilityScore,
        BigDecimal totalEnergyKwh,
        BigDecimal totalWaterLiters,
        BigDecimal totalWasteKg,
        BigDecimal totalCarbonKgCo2e
) {}
