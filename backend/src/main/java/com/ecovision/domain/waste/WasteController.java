package com.ecovision.domain.waste;

import com.ecovision.shared.response.ApiResponse;
import com.ecovision.security.CurrentUser;
import com.ecovision.domain.user.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/waste")
@RequiredArgsConstructor
@Slf4j
public class WasteController {

    private final WasteService wasteService;

    /**
     * POST /api/v1/waste/analyze
     * Analyze waste data with AI and save record.
     */
    @PostMapping("/analyze")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<WasteRecord>> analyze(
            @Valid @RequestBody WasteAnalysisRequest request,
            @CurrentUser User currentUser) {
        log.info("Waste analysis request from user: {}", currentUser.getId());
        WasteRecord record = wasteService.analyzeAndSave(request, currentUser);
        return ResponseEntity.ok(ApiResponse.success(record, "Waste analyzed successfully"));
    }

    /**
     * GET /api/v1/waste/records
     * List user's waste records with pagination.
     */
    @GetMapping("/records")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Page<WasteRecord>>> getRecords(
            @CurrentUser User currentUser,
            @PageableDefault(size = 10, sort = "recordedAt") Pageable pageable) {
        Page<WasteRecord> records = wasteService.getUserRecords(currentUser.getId(), pageable);
        return ResponseEntity.ok(ApiResponse.success(records));
    }

    /**
     * GET /api/v1/waste/records/{id}
     * Get a specific waste record.
     */
    @GetMapping("/records/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<WasteRecord>> getRecord(
            @PathVariable UUID id,
            @CurrentUser User currentUser) {
        WasteRecord record = wasteService.getRecord(id, currentUser.getId());
        return ResponseEntity.ok(ApiResponse.success(record));
    }
}
