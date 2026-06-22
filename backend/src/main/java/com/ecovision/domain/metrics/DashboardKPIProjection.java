package com.ecovision.domain.metrics;

import java.math.BigDecimal;

public interface DashboardKPIProjection {

    BigDecimal getAvgEnergyKwh();

    BigDecimal getAvgWaterLiters();

    BigDecimal getAvgWasteKg();

    BigDecimal getAvgCarbonKgCo2e();

    BigDecimal getAvgRenewableEnergyPct();

    BigDecimal getAvgSustainabilityScore();

    Long getRecordCount();
}
