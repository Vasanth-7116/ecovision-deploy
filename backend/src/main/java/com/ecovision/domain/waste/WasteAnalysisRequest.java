package com.ecovision.domain.waste;

import jakarta.validation.constraints.DecimalMin;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class WasteAnalysisRequest {

    @DecimalMin(value = "0.0", message = "Plastic kg cannot be negative")
    private BigDecimal plasticKg = BigDecimal.ZERO;

    @DecimalMin(value = "0.0")
    private BigDecimal paperKg = BigDecimal.ZERO;

    @DecimalMin(value = "0.0")
    private BigDecimal foodKg = BigDecimal.ZERO;

    @DecimalMin(value = "0.0")
    private BigDecimal eWasteKg = BigDecimal.ZERO;

    @DecimalMin(value = "0.0")
    private BigDecimal hazardousKg = BigDecimal.ZERO;

    @DecimalMin(value = "0.0")
    private BigDecimal otherKg = BigDecimal.ZERO;

    private Boolean requestAiAnalysis = true;
}
