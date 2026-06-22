package com.ecovision.domain.carbon;

import com.ecovision.shared.response.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import com.ecovision.security.CurrentUser;
import com.ecovision.domain.user.User;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/carbon")
@RequiredArgsConstructor
@Slf4j
public class CarbonController {

    private final CarbonService carbonService;

    /**
     * POST /api/v1/carbon/calculate
     * Calculate carbon footprint and generate AI recommendations.
     */
    @PostMapping("/calculate")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<CarbonReport>> calculate(
            @Valid @RequestBody CarbonCalculationRequest request,
            @CurrentUser User currentUser) {
        log.info("Carbon calculation request from user: {}", currentUser.getId());
        CarbonReport report = carbonService.calculateAndSave(request, currentUser);
        return ResponseEntity.ok(ApiResponse.success(report, "Carbon footprint calculated successfully"));
    }

    /**
     * GET /api/v1/carbon/reports
     * List user's carbon reports with pagination.
     */
    @GetMapping("/reports")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Page<CarbonReport>>> getReports(
            @CurrentUser User currentUser,
            @PageableDefault(size = 10, sort = "createdAt") Pageable pageable) {
        Page<CarbonReport> reports = carbonService.getUserReports(currentUser.getId(), pageable);
        return ResponseEntity.ok(ApiResponse.success(reports));
    }

    /**
     * GET /api/v1/carbon/reports/{id}
     * Get a single carbon report by ID.
     */
    @GetMapping("/reports/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<CarbonReport>> getReport(
            @PathVariable UUID id,
            @CurrentUser User currentUser) {
        CarbonReport report = carbonService.getReport(id, currentUser.getId());
        return ResponseEntity.ok(ApiResponse.success(report));
    }

    /**
     * DELETE /api/v1/carbon/reports/{id}
     * Delete a carbon report (owner or admin only).
     */
    @DeleteMapping("/reports/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Void>> deleteReport(
            @PathVariable UUID id,
            @CurrentUser User currentUser) {
        carbonService.deleteReport(id, currentUser);
        return ResponseEntity.ok(ApiResponse.success(null, "Report deleted successfully"));
    }

    /**
     * GET /api/v1/carbon/benchmark
     * Get campus average carbon footprint for peer comparison.
     */
    @GetMapping("/benchmark")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<CarbonBenchmarkResponse>> getBenchmark(
            @RequestParam(defaultValue = "6") int months,
            @CurrentUser User currentUser) {
        CarbonBenchmarkResponse benchmark = carbonService.getCampusBenchmark(
                currentUser.getCampus() != null ? currentUser.getCampus().getId() : null,
                months
        );
        return ResponseEntity.ok(ApiResponse.success(benchmark));
    }
}
