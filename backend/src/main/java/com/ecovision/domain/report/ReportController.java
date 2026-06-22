package com.ecovision.domain.report;

import com.ecovision.domain.user.User;
import com.ecovision.security.CurrentUser;
import com.ecovision.shared.response.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/reports")
@RequiredArgsConstructor
public class ReportController {

    private final ReportService reportService;

    @PostMapping("/generate")
    @PreAuthorize("hasAnyAuthority('ADMIN', 'SUSTAINABILITY_OFFICER')")
    public ResponseEntity<ApiResponse<Report>> generateReport(
            @Valid @RequestBody ReportRequests.GenerateReportRequest request,
            @CurrentUser User currentUser) {
        Report report = reportService.initiateReportGeneration(request, currentUser);
        return ResponseEntity.ok(ApiResponse.success(report, "Report generation started"));
    }

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Page<Report>>> getReports(
            @CurrentUser User currentUser,
            @PageableDefault(size = 10, sort = "createdAt") Pageable pageable) {
        Page<Report> reports = reportService.getCampusReports(currentUser.getCampus().getId(), pageable);
        return ResponseEntity.ok(ApiResponse.success(reports));
    }

    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Report>> getReport(
            @PathVariable UUID id,
            @CurrentUser User currentUser) {
        Report report = reportService.getReport(id, currentUser.getCampus().getId());
        return ResponseEntity.ok(ApiResponse.success(report));
    }
}
