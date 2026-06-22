package com.ecovision.domain.gamification;

import com.ecovision.domain.campus.Campus;
import com.ecovision.domain.campus.CampusRepository;
import com.ecovision.domain.metrics.SustainabilityMetrics;
import com.ecovision.domain.metrics.SustainabilityMetricsRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class GamificationService {

    private final CampusRepository campusRepository;
    private final SustainabilityMetricsRepository metricsRepository;

    public List<LeaderboardEntryDto> getLeaderboard(String timeframe) {
        log.info("Calculating gamification leaderboard for timeframe: {}", timeframe);
        
        LocalDate endDate = LocalDate.now();
        LocalDate startDate;
        
        if ("yearly".equalsIgnoreCase(timeframe)) {
            startDate = endDate.minusDays(365);
        } else {
            // Default to monthly
            startDate = endDate.minusDays(30);
        }

        List<Campus> campuses = campusRepository.findAll();
        List<LeaderboardEntryDto> entries = new ArrayList<>();

        for (Campus campus : campuses) {
            List<Object[]> rawKpis = metricsRepository.findDashboardKPIsRaw(campus.getId(), startDate, endDate);
            
            // Default scores
            int score = 50; 
            String reduction = "0%";
            int streak = calculateStreak(campus.getId());
            
            Map<String, String> breakdown = new HashMap<>();
            breakdown.put("solar", "+0");
            breakdown.put("waste", "+0");
            breakdown.put("water", "+0");
            
            if (rawKpis != null && !rawKpis.isEmpty() && rawKpis.get(0)[0] != null) {
                Object[] row = rawKpis.get(0);
                // rawKpis returns: 
                // [0] avgEnergy, [1] avgWater, [2] avgWaste, [3] avgCarbon, [4] avgScore, 
                // [5] sumEnergy, [6] sumWater, [7] sumWaste, [8] sumCarbon
                BigDecimal avgScore = (BigDecimal) row[4];
                score = avgScore != null ? avgScore.intValue() : score;
                
                // Score breakdowns based on actual metrics (simplified gamification logic)
                BigDecimal avgEnergy = (BigDecimal) row[0];
                BigDecimal avgWaste = (BigDecimal) row[2];
                BigDecimal avgWater = (BigDecimal) row[1];
                
                // Compare with previous period to get real reduction
                LocalDate prevEndDate = startDate.minusDays(1);
                LocalDate prevStartDate = "yearly".equalsIgnoreCase(timeframe) ? prevEndDate.minusDays(365) : prevEndDate.minusDays(30);
                List<Object[]> prevKpis = metricsRepository.findDashboardKPIsRaw(campus.getId(), prevStartDate, prevEndDate);
                
                if (prevKpis != null && !prevKpis.isEmpty() && prevKpis.get(0)[0] != null) {
                    Object[] prevRow = prevKpis.get(0);
                    BigDecimal prevScore = (BigDecimal) prevRow[4];
                    if (prevScore != null && prevScore.compareTo(BigDecimal.ZERO) > 0) {
                        double diff = ((score - prevScore.doubleValue()) / prevScore.doubleValue()) * 100.0;
                        if (diff > 0) {
                            reduction = "+" + String.format("%.1f%%", diff);
                        } else {
                            reduction = String.format("%.1f%%", diff);
                        }
                    }
                } else {
                    // No previous data
                    reduction = "N/A";
                }
                
                // Score breakdowns based on actual metrics (simplified gamification logic)
                
                int solarPts = (avgEnergy != null && avgEnergy.doubleValue() < 2500) ? 15 : 5;
                int wastePts = (avgWaste != null && avgWaste.doubleValue() < 150) ? 10 : 2;
                int waterPts = (avgWater != null && avgWater.doubleValue() < 60000) ? 5 : -2;
                
                breakdown.put("solar", (solarPts > 0 ? "+" : "") + solarPts);
                breakdown.put("waste", (wastePts > 0 ? "+" : "") + wastePts);
                breakdown.put("water", (waterPts > 0 ? "+" : "") + waterPts);
            }
            
            entries.add(LeaderboardEntryDto.builder()
                    .name(campus.getName())
                    .score(score)
                    .reduction(reduction)
                    .streak(streak)
                    .breakdown(breakdown)
                    .build());
        }

        // Sort descending by score and assign ranks
        entries.sort((a, b) -> Integer.compare(b.getScore(), a.getScore()));
        
        for (int i = 0; i < entries.size(); i++) {
            entries.get(i).setRank(i + 1);
        }

        return entries;
    }
    
    private int calculateStreak(UUID campusId) {
        // Simplified streak logic: how many recent consecutive months had a score > 70
        LocalDate sixMonthsAgo = LocalDate.now().minusMonths(6);
        List<SustainabilityMetrics> recent = metricsRepository.findHeatmapData(campusId, sixMonthsAgo);
        int streak = 0;
        // Count backwards from most recent
        for (int i = recent.size() - 1; i >= 0; i--) {
            if (recent.get(i).getSustainabilityScore() != null && recent.get(i).getSustainabilityScore().doubleValue() > 70.0) {
                streak++;
            } else {
                break;
            }
        }
        return streak;
    }
}
