package com.ecovision.domain.report;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;

public class ReportRequests {

    @Data
    public static class GenerateReportRequest {
        @NotNull(message = "Report type is required")
        private Report.ReportType type;

        private LocalDate dateFrom;
        private LocalDate dateTo;
        private String title;
    }
}
