package com.ecovision.domain.gamification;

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
import java.util.Map;

@RestController
@RequestMapping("/api/v1/gamification")
@RequiredArgsConstructor
@Slf4j
public class GamificationController {

    private final GamificationService gamificationService;

    @GetMapping("/profile")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getProfile(@CurrentUser User currentUser) {
        log.info("Fetching gamification profile for user: {}", currentUser.getEmail());
        
        List<LeaderboardEntryDto> leaderboard = gamificationService.getLeaderboard("monthly");
        LeaderboardEntryDto userCampusEntry = leaderboard.stream()
                .filter(e -> e.getName().equals(currentUser.getCampus().getName()))
                .findFirst().orElse(null);

        int score = userCampusEntry != null ? userCampusEntry.getScore() : 50;
        int rank = userCampusEntry != null ? userCampusEntry.getRank() : 0;
        int totalCampuses = leaderboard.size();
        
        String rankTitle = "Eco Learner";
        if (score >= 90) rankTitle = "Eco Champion";
        else if (score >= 70) rankTitle = "Sustainability Leader";
        
        List<Map<String, String>> badges = new java.util.ArrayList<>();
        if (userCampusEntry != null) {
            String solar = userCampusEntry.getBreakdown().get("solar");
            if (solar != null && solar.startsWith("+") && Integer.parseInt(solar.substring(1)) >= 10) {
                badges.add(Map.of("id", "b1", "name", "Solar Pioneer", "icon", "sun", "description", "High solar efficiency score this month"));
            }
            String water = userCampusEntry.getBreakdown().get("water");
            if (water != null && water.startsWith("+") && Integer.parseInt(water.substring(1)) >= 5) {
                badges.add(Map.of("id", "b2", "name", "Water Saver", "icon", "droplet", "description", "Excellent water conservation score"));
            }
            String waste = userCampusEntry.getBreakdown().get("waste");
            if (waste != null && waste.startsWith("+") && Integer.parseInt(waste.substring(1)) >= 5) {
                badges.add(Map.of("id", "b3", "name", "Zero Waste", "icon", "trash-2", "description", "Great waste diversion score"));
            }
            if (userCampusEntry.getStreak() >= 3) {
                badges.add(Map.of("id", "b4", "name", "Hot Streak", "icon", "flame", "description", "Maintained high score for 3+ months"));
            }
        }
        
        var profile = Map.<String, Object>of(
            "score", score,
            "rank", rankTitle,
            "badges", badges,
            "leaderboardPosition", rank,
            "totalUsers", totalCampuses
        );
        
        return ResponseEntity.ok(ApiResponse.success(profile));
    }

    @GetMapping("/leaderboard")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<LeaderboardEntryDto>>> getLeaderboard(
            @RequestParam(defaultValue = "monthly") String timeframe) {
        log.info("Fetching leaderboard for timeframe: {}", timeframe);
        List<LeaderboardEntryDto> leaderboard = gamificationService.getLeaderboard(timeframe);
        return ResponseEntity.ok(ApiResponse.success(leaderboard));
    }
}
