package com.ecovision.domain.campus;

import com.ecovision.domain.user.User;
import com.ecovision.security.CurrentUser;
import com.ecovision.shared.response.ApiResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.math.BigDecimal;

record TargetDto(BigDecimal co2TargetKg, BigDecimal wasteTargetKg) {}
record RegulatoryLimitsDto(BigDecimal maxCarbonKgCo2e, BigDecimal maxEnergyKwh, BigDecimal maxWaterLiters, BigDecimal maxWasteKg) {}

@RestController
@RequestMapping("/api/v1/campuses")
@RequiredArgsConstructor
@Slf4j
public class CampusController {

    private final CampusRepository campusRepository;

    @PostMapping("/me/buildings")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_SUSTAINABILITY_OFFICER')")
    public ResponseEntity<ApiResponse<Campus>> addBuilding(
            @RequestBody BuildingDto buildingDto,
            @CurrentUser User currentUser) {
        log.info("Adding building to campus for user: {}", currentUser.getEmail());
        
        Campus campus = campusRepository.findById(currentUser.getCampus().getId()).orElseThrow();
        
        Map<String, Object> settings = campus.getSettings();
        if (settings == null) {
            settings = new HashMap<>();
            campus.setSettings(settings);
        }
        
        List<Map<String, String>> buildings = (List<Map<String, String>>) settings.getOrDefault("buildings", new ArrayList<>());
        
        // Convert to mutable list if it's not
        if (!(buildings instanceof ArrayList)) {
            buildings = new ArrayList<>(buildings);
        }
        
        String newId = UUID.randomUUID().toString();
        Map<String, String> b = new HashMap<>();
        b.put("id", newId);
        b.put("name", buildingDto.getName());
        buildings.add(b);
        
        settings.put("buildings", buildings);
        
        Campus saved = campusRepository.save(campus);
        return ResponseEntity.ok(ApiResponse.success(saved, "Building added successfully"));
    }

    @DeleteMapping("/me/buildings/{id}")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_SUSTAINABILITY_OFFICER')")
    public ResponseEntity<ApiResponse<Campus>> removeBuilding(
            @PathVariable String id,
            @CurrentUser User currentUser) {
        log.info("Removing building {} from campus for user: {}", id, currentUser.getEmail());
        
        Campus campus = campusRepository.findById(currentUser.getCampus().getId()).orElseThrow();
        Map<String, Object> settings = campus.getSettings();
        
        if (settings != null && settings.containsKey("buildings")) {
            List<Map<String, String>> buildings = (List<Map<String, String>>) settings.get("buildings");
            if (!(buildings instanceof ArrayList)) {
                buildings = new ArrayList<>(buildings);
            }
            buildings.removeIf(b -> id.equals(b.get("id")));
            settings.put("buildings", buildings);
            campusRepository.save(campus);
        }
        
        return ResponseEntity.ok(ApiResponse.success(campus, "Building removed successfully"));
    }

    @PatchMapping("/me/targets")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_SUSTAINABILITY_OFFICER')")
    public ResponseEntity<ApiResponse<Campus>> updateTargets(
            @RequestBody TargetDto targetDto,
            @CurrentUser User currentUser) {
        log.info("Updating targets for campus of user: {}", currentUser.getEmail());
        
        Campus campus = campusRepository.findById(currentUser.getCampus().getId()).orElseThrow();
        Map<String, Object> settings = campus.getSettings();
        if (settings == null) {
            settings = new HashMap<>();
            campus.setSettings(settings);
        }
        
        Map<String, Object> targets = new HashMap<>();
        if (targetDto.co2TargetKg() != null) targets.put("co2TargetKg", targetDto.co2TargetKg());
        if (targetDto.wasteTargetKg() != null) targets.put("wasteTargetKg", targetDto.wasteTargetKg());
        
        settings.put("targets", targets);
        
        Campus saved = campusRepository.save(campus);
        return ResponseEntity.ok(ApiResponse.success(saved, "Targets updated successfully"));
    }

    @PatchMapping("/me/regulatory-limits")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_SUSTAINABILITY_OFFICER')")
    public ResponseEntity<ApiResponse<Campus>> updateRegulatoryLimits(
            @RequestBody RegulatoryLimitsDto limitsDto,
            @CurrentUser User currentUser) {
        log.info("Updating regulatory limits for campus of user: {}", currentUser.getEmail());
        
        Campus campus = campusRepository.findById(currentUser.getCampus().getId()).orElseThrow();
        Map<String, Object> settings = campus.getSettings();
        if (settings == null) {
            settings = new HashMap<>();
            campus.setSettings(settings);
        }
        
        Map<String, Object> limits = new HashMap<>();
        if (limitsDto.maxCarbonKgCo2e() != null) limits.put("maxCarbonKgCo2e", limitsDto.maxCarbonKgCo2e());
        if (limitsDto.maxEnergyKwh() != null) limits.put("maxEnergyKwh", limitsDto.maxEnergyKwh());
        if (limitsDto.maxWaterLiters() != null) limits.put("maxWaterLiters", limitsDto.maxWaterLiters());
        if (limitsDto.maxWasteKg() != null) limits.put("maxWasteKg", limitsDto.maxWasteKg());
        
        settings.put("regulatoryLimits", limits);
        
        Campus saved = campusRepository.save(campus);
        return ResponseEntity.ok(ApiResponse.success(saved, "Regulatory limits updated successfully"));
    }
}
