package com.ecovision.domain.metrics;

import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

@RestController
@RequestMapping("/api/v1/telemetry")
@Slf4j
public class TelemetryController {

    private final List<SseEmitter> emitters = new CopyOnWriteArrayList<>();

    /**
     * GET /api/v1/telemetry/live
     * Subscribes the frontend to the Live Telemetry stream.
     * The actual messages are pushed by the TelemetryConsumer (from RabbitMQ).
     */
    @GetMapping(value = "/live", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamLiveTelemetry() {
        SseEmitter emitter = new SseEmitter(120000L); // 2 minutes timeout
        this.emitters.add(emitter);

        emitter.onCompletion(() -> this.emitters.remove(emitter));
        emitter.onTimeout(() -> {
            emitter.complete();
            this.emitters.remove(emitter);
        });
        emitter.onError((e) -> {
            emitter.completeWithError(e);
            this.emitters.remove(emitter);
        });

        return emitter;
    }

    private final MetricsService metricsService;
    private final org.springframework.amqp.rabbit.core.RabbitTemplate rabbitTemplate;
    private final com.fasterxml.jackson.databind.ObjectMapper objectMapper;

    public TelemetryController(MetricsService metricsService, 
                               org.springframework.amqp.rabbit.core.RabbitTemplate rabbitTemplate, 
                               com.fasterxml.jackson.databind.ObjectMapper objectMapper) {
        this.metricsService = metricsService;
        this.rabbitTemplate = rabbitTemplate;
        this.objectMapper = objectMapper;
    }

    /**
     * POST /api/v1/telemetry/ingest
     * Called by manual reading form OR external IoT hardware.
     */
    @org.springframework.web.bind.annotation.PostMapping(value = "/ingest")
    public org.springframework.http.ResponseEntity<com.ecovision.shared.response.ApiResponse<Void>> recordTelemetry(
            @jakarta.validation.Valid @org.springframework.web.bind.annotation.RequestBody com.ecovision.domain.metrics.dto.TelemetryIngestRequest request,
            @org.springframework.security.core.annotation.AuthenticationPrincipal com.ecovision.domain.user.User currentUser) {
        
        // 1. Save to database
        java.math.BigDecimal energyKwh = request.powerKw().multiply(java.math.BigDecimal.valueOf(24));
        java.math.BigDecimal waterLiters = request.waterFlowLpm().multiply(java.math.BigDecimal.valueOf(60 * 24));
        
        metricsService.addMetricEntry(
                currentUser.getCampus().getId(),
                java.time.LocalDate.now(),
                energyKwh,
                waterLiters,
                request.wasteKg(),
                currentUser,
                request.hvacLoadPct()
        );

        // 2. Publish to RabbitMQ for live SSE broadcast
        try {
            java.util.Map<String, Object> payload = new java.util.HashMap<>();
            payload.put("timestamp", java.time.OffsetDateTime.now().toString());
            payload.put("powerKw", request.powerKw().toString());
            payload.put("waterFlowLpm", request.waterFlowLpm().toString());
            payload.put("hvacLoadPct", request.hvacLoadPct().toString());
            payload.put("activeSensors", request.activeSensors());

            String messageJson = objectMapper.writeValueAsString(payload);
            rabbitTemplate.convertAndSend("iot.exchange", "iot.telemetry", messageJson);
        } catch (Exception e) {
            log.error("Failed to publish telemetry to RabbitMQ", e);
        }

        return org.springframework.http.ResponseEntity.ok().build();
    }

    /**
     * Called by the TelemetryConsumer to broadcast a message to all active clients.
     */
    public void broadcastTelemetry(String messageJson) {
        List<SseEmitter> deadEmitters = new java.util.ArrayList<>();
        
        for (SseEmitter emitter : emitters) {
            try {
                emitter.send(SseEmitter.event().data(messageJson));
            } catch (IOException e) {
                deadEmitters.add(emitter);
            }
        }
        
        this.emitters.removeAll(deadEmitters);
    }
}
