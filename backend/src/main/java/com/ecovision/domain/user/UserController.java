package com.ecovision.domain.user;

import com.ecovision.security.CurrentUser;
import com.ecovision.shared.response.ApiResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
@Slf4j
public class UserController {

    private final UserRepository userRepository;

    @PutMapping("/me/settings")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<User>> updateSettings(
            @RequestBody UserSettingsDto settings,
            @CurrentUser User currentUser) {
        log.info("Updating settings for user: {}", currentUser.getEmail());
        
        // We need to fetch from DB to ensure we are attached
        User user = userRepository.findById(currentUser.getId()).orElseThrow();
        
        if (settings.getPushAlerts() != null) user.setPushAlerts(settings.getPushAlerts());
        if (settings.getWeeklyDigest() != null) user.setWeeklyDigest(settings.getWeeklyDigest());
        if (settings.getDarkMode() != null) user.setDarkMode(settings.getDarkMode());
        if (settings.getAutoIndex() != null) user.setAutoIndex(settings.getAutoIndex());
        if (settings.getMeasurementUnit() != null) user.setMeasurementUnit(settings.getMeasurementUnit());
        
        User saved = userRepository.save(user);
        return ResponseEntity.ok(ApiResponse.success(saved, "Settings updated successfully"));
    }
}
