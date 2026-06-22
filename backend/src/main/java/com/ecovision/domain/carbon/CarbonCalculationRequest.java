package com.ecovision.domain.carbon;

import jakarta.validation.constraints.*;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class CarbonCalculationRequest {

    @DecimalMin(value = "0.0", message = "Electricity kWh cannot be negative")
    @DecimalMax(value = "999999.999", message = "Electricity kWh value too large")
    @NotNull(message = "Electricity kWh is required")
    private BigDecimal electricityKwh;

    @DecimalMin(value = "0.0")
    @DecimalMax(value = "9999999.999")
    private BigDecimal waterLiters = BigDecimal.ZERO;

    @DecimalMin(value = "0.0")
    private BigDecimal transportCarKm = BigDecimal.ZERO;

    @DecimalMin(value = "0.0")
    private BigDecimal transportBusKm = BigDecimal.ZERO;

    @DecimalMin(value = "0.0")
    private BigDecimal transportFlightKm = BigDecimal.ZERO;

    @DecimalMin(value = "0.0")
    private BigDecimal paperKg = BigDecimal.ZERO;

    @DecimalMin(value = "0.0")
    private BigDecimal foodMeatKg = BigDecimal.ZERO;

    @DecimalMin(value = "0.0")
    private BigDecimal foodVegKg = BigDecimal.ZERO;

    @NotNull(message = "Report month is required")
    private LocalDate reportMonth;

    private Boolean useAiInsights = true;
}
