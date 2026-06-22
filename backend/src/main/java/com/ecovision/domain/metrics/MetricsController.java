package com.ecovision.domain.metrics;

import com.ecovision.domain.metrics.dto.DashboardKPIDto;
import com.ecovision.domain.metrics.dto.MetricsTrendPoint;
import com.ecovision.domain.user.User;
import com.ecovision.security.CurrentUser;
import com.ecovision.shared.response.ApiResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/metrics")
@RequiredArgsConstructor
@Slf4j
public class MetricsController {

    private final MetricsService metricsService;

    /**
     * GET /api/v1/metrics/dashboard
     * Returns the aggregated KPIs for the dashboard.
     */
    @GetMapping("/dashboard")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<DashboardKPIDto>> getDashboardKPIs(
            @RequestParam(defaultValue = "30") int periodDays,
            @CurrentUser User currentUser) {
        log.info("Fetching dashboard KPIs for user: {}", currentUser.getEmail());
        DashboardKPIDto kpis = metricsService.getDashboardKPIs(currentUser.getCampus().getId(), periodDays);
        return ResponseEntity.ok(ApiResponse.success(kpis));
    }

    /**
     * GET /api/v1/metrics/trends
     * Returns historical trend data for the line chart.
     */
    @GetMapping("/trends")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<MetricsTrendPoint>>> getTrends(
            @RequestParam(defaultValue = "6") int months,
            @CurrentUser User currentUser) {
        log.info("Fetching metrics trends for user: {}", currentUser.getEmail());
        List<MetricsTrendPoint> trends = metricsService.getMonthlyTrends(currentUser.getCampus().getId(), months);
        return ResponseEntity.ok(ApiResponse.success(trends));
    }

    /**
     * GET /api/v1/metrics/projections
     * Returns forecasted trend data based on what-if parameters.
     */
    @GetMapping("/projections")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<MetricsTrendPoint>>> getProjections(
            @RequestParam(defaultValue = "12") int months,
            @RequestParam(defaultValue = "0") double solarPct,
            @RequestParam(defaultValue = "0") double fleetPct,
            @CurrentUser User currentUser) {
        log.info("Fetching projected metrics for user: {} with Solar={}%, Fleet={}%", currentUser.getEmail(), solarPct, fleetPct);
        List<MetricsTrendPoint> projections = metricsService.getProjections(
                currentUser.getCampus().getId(), months, solarPct, fleetPct);
        return ResponseEntity.ok(ApiResponse.success(projections));
    }
    @GetMapping("/heatmap")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<java.util.Map<String, java.math.BigDecimal>>> getHeatmap(
            @CurrentUser User currentUser) {
        log.info("Fetching heatmap data for user: {}", currentUser.getEmail());
        java.util.Map<String, java.math.BigDecimal> heatmap = metricsService.getHeatmapData(currentUser.getCampus().getId());
        return ResponseEntity.ok(ApiResponse.success(heatmap));
    }

    /**
     * GET /api/v1/metrics/peer-comparison
     * Returns average metrics across all other campuses.
     */
    @GetMapping("/peer-comparison")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<java.util.Map<String, Object>>> getPeerComparison(
            @RequestParam(defaultValue = "30") int periodDays,
            @CurrentUser User currentUser) {
        log.info("Fetching peer comparison for user: {}", currentUser.getEmail());
        java.util.Map<String, Object> comparison = metricsService.getPeerComparison(currentUser.getCampus().getId(), periodDays);
        return ResponseEntity.ok(ApiResponse.success(comparison));
    }

    public record DataEntryRequest(String metricDate, java.math.BigDecimal energyKwh, java.math.BigDecimal waterLiters, java.math.BigDecimal wasteKg) {}

    /**
     * POST /api/v1/metrics/entry
     * Manual data entry for a specific month.
     */
    @org.springframework.web.bind.annotation.PostMapping("/entry")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<String>> addEntry(
            @org.springframework.web.bind.annotation.RequestBody DataEntryRequest request,
            @CurrentUser User currentUser) {
        log.info("Manual data entry for user: {}", currentUser.getEmail());
        java.time.LocalDate date = java.time.LocalDate.parse(request.metricDate());
        metricsService.addMetricEntry(currentUser.getCampus().getId(), date, request.energyKwh(), request.waterLiters(), request.wasteKg(), currentUser, null);
        return ResponseEntity.ok(ApiResponse.success("Entry saved successfully"));
    }
}
