package com.ecovision.domain.ai;

import com.ecovision.shared.response.ApiResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.OffsetDateTime;
import java.util.Map;

import com.ecovision.domain.user.User;
import com.ecovision.security.CurrentUser;
import com.ecovision.domain.metrics.MetricsService;
import com.ecovision.domain.metrics.dto.DashboardKPIDto;
import com.ecovision.integration.ai.AIServiceClient;
import org.springframework.web.bind.annotation.GetMapping;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;

@RestController
@RequestMapping("/api/v1/ai/action")
@RequiredArgsConstructor
@Slf4j
public class AiActionController {

    private final JavaMailSender mailSender;
    private final MetricsService metricsService;
    private final AIServiceClient aiServiceClient;
    private final org.springframework.data.redis.core.StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public record ActionRequest(String actionType, String target, String urgency, String details) {}

    @GetMapping("/insight")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> getDashboardInsight(@CurrentUser User currentUser) {
        String redisKey = "campus:insight:" + currentUser.getCampus().getId();
        String cachedInsight = redisTemplate.opsForValue().get(redisKey);

        if (cachedInsight != null) {
            try {
                Map<String, Object> insightMap = objectMapper.readValue(cachedInsight, Map.class);
                return ResponseEntity.ok(insightMap);
            } catch (Exception e) {
                log.error("Failed to parse cached insight", e);
            }
        }
        
        // Default empty state if background job hasn't run yet or no data exists
        return ResponseEntity.ok(Map.of(
            "insight", "Log your first data to receive AI insights.",
            "actionType", "Data Entry",
            "target", "Campus Dashboard"
        ));
    }

    @PostMapping("/dispatch")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Map<String, String>>> dispatchAction(@RequestBody ActionRequest request) {
        log.info("Received AI actionable request: type={}, target={}", request.actionType(), request.target());
        
        // In a real app, this would route to a ticketing system like Jira or ServiceNow.
        // For EcoVision, we simulate it by sending an email via Mailhog.
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom("ai-system@ecovision.ai");
            message.setTo("facilities@ecovision.ai");
            message.setSubject("[" + request.urgency().toUpperCase() + "] AI Dispatch: " + request.actionType());
            message.setText(String.format(
                    "Action Required:\n\nTarget: %s\nDetails: %s\nDispatched At: %s\n\n- EcoVision AI Agent",
                    request.target(),
                    request.details(),
                    OffsetDateTime.now()
            ));
            
            mailSender.send(message);
            log.info("Action dispatched successfully via email.");
            
            return ResponseEntity.ok(ApiResponse.success(Map.of(
                    "status", "DISPATCHED",
                    "ticketId", "TKT-" + (System.currentTimeMillis() % 100000),
                    "message", "Maintenance ticket created and dispatched to facilities."
            )));
        } catch (Exception e) {
            log.error("Failed to dispatch action", e);
            return ResponseEntity.internalServerError().body(ApiResponse.error("DISPATCH_FAILED", "Failed to dispatch action: " + e.getMessage()));
        }
    }
}
