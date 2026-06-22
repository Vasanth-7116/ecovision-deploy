package com.ecovision.domain.ai;

import com.ecovision.domain.campus.CampusRepository;
import com.ecovision.domain.metrics.MetricsService;
import com.ecovision.domain.metrics.dto.DashboardKPIDto;
import com.ecovision.integration.ai.AIServiceClient;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;

@Service
@RequiredArgsConstructor
@Slf4j
public class AiInsightJob {

    private final CampusRepository campusRepository;
    private final MetricsService metricsService;
    private final AIServiceClient aiServiceClient;
    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;

    /**
     * Runs every hour to pre-compute AI insights for all campuses.
     * Prevents the dashboard from blocking on live LLM generation.
     */
    @Scheduled(fixedRate = 3600000) // 1 hour
    public void generateInsightsAsync() {
        log.info("Starting scheduled AI Insight generation job...");
        
        campusRepository.findAll().forEach(campus -> {
            try {
                DashboardKPIDto kpis = metricsService.getDashboardKPIs(campus.getId(), 30);
                
                // If there is zero data, don't generate an insight
                if (kpis.totalEnergyKwh() == null || kpis.totalEnergyKwh().doubleValue() == 0) {
                    return;
                }

                String prompt = String.format(
                    "You are the EcoVision AI. Analyze the following 30-day KPIs for campus '%s':\n" +
                    "- Energy: %.2f kWh\n- Water: %.2f L\n- Waste: %.2f kg\n- Carbon: %.2f kg CO2e\n\n" +
                    "Return exactly one short, actionable insight sentence. Also provide a recommended actionType and target area.\n" +
                    "Format your response as valid JSON with three keys: 'insight', 'actionType', and 'target'. " +
                    "Example: {\"insight\": \"Energy usage spiked this month.\", \"actionType\": \"HVAC Audit\", \"target\": \"Main Building\"}",
                    campus.getName(),
                    kpis.totalEnergyKwh(), kpis.totalWaterLiters(), kpis.totalWasteKg(), kpis.totalCarbonKgCo2e()
                );

                Map<String, Object> aiResponse = aiServiceClient.chatComplete("system-insight", List.of(
                        Map.of("role", "user", "content", prompt)
                ), true, 0.7);

                if (aiResponse.containsKey("response")) {
                    String rawText = (String) aiResponse.get("response");
                    
                    // Cleanup markdown
                    rawText = rawText.replaceAll("```json", "").replaceAll("```", "").trim();
                    
                    // Parse and save to Redis with a 2-hour TTL
                    Map<String, Object> jsonMap = objectMapper.readValue(rawText, Map.class);
                    String redisKey = "campus:insight:" + campus.getId();
                    redisTemplate.opsForValue().set(redisKey, objectMapper.writeValueAsString(jsonMap), 2, TimeUnit.HOURS);
                    
                    log.info("Successfully pre-computed insight for campus {}", campus.getName());
                }

            } catch (Exception e) {
                log.error("Failed to generate async insight for campus {}", campus.getId(), e);
            }
        });
        
        log.info("Finished scheduled AI Insight generation job.");
    }
}
