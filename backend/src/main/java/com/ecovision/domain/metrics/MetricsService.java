package com.ecovision.domain.metrics;

import com.ecovision.domain.campus.CampusRepository;
import com.ecovision.domain.metrics.dto.DashboardKPIDto;
import com.ecovision.domain.metrics.dto.MetricsTrendPoint;
import com.ecovision.domain.user.User;
import com.ecovision.domain.campus.Campus;
import com.ecovision.shared.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import com.ecovision.domain.notification.Notification;
import com.ecovision.domain.notification.NotificationRepository;
import com.ecovision.domain.notification.NotificationType;
import com.ecovision.domain.user.UserRepository;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.web.client.RestTemplate;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpEntity;
import org.springframework.http.MediaType;
import org.springframework.beans.factory.annotation.Value;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class MetricsService {

    private final SustainabilityMetricsRepository metricsRepository;
    private final CampusRepository campusRepository;
    private final UserRepository userRepository;
    private final NotificationRepository notificationRepository;
    private final RestTemplate restTemplate = new RestTemplate();

    @Value("${ecovision.ai-service.url:http://ai-service:8001}")
    private String aiServiceUrl;

    @Value("${ecovision.ai-service.api-key:eco_svc_k_9f8b2c4d5e6a7b8c9d0e1f2a3b4c5d6e}")
    private String aiServiceApiKey;

    @Cacheable(value = "dashboard-kpis", key = "#campusId + '-' + #periodDays")
    public DashboardKPIDto getDashboardKPIs(UUID campusId, int periodDays) {
        LocalDate dateTo = LocalDate.now();
        LocalDate dateFrom = dateTo.minusDays(periodDays);
        List<Object[]> res = metricsRepository.findDashboardKPIsRaw(campusId, dateFrom, dateTo);
        if (res == null || res.isEmpty() || res.get(0)[0] == null) {
            return new DashboardKPIDto(
                    BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO,
                    BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO,
                    BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO
            );
        }
        Object[] row = res.get(0);
        return new DashboardKPIDto(
                toBigDecimal(row[0]), toBigDecimal(row[1]), toBigDecimal(row[2]),
                toBigDecimal(row[3]), toBigDecimal(row[4]), toBigDecimal(row[5]),
                toBigDecimal(row[6]), toBigDecimal(row[7]), toBigDecimal(row[8])
        );
    }

    private BigDecimal toBigDecimal(Object val) {
        if (val == null) return BigDecimal.ZERO;
        if (val instanceof BigDecimal) return (BigDecimal) val;
        return new BigDecimal(val.toString());
    }

    @Cacheable(value = "metrics-trends", key = "#campusId + '-' + #months")
    public List<MetricsTrendPoint> getMonthlyTrends(UUID campusId, int months) {
        LocalDate dateFrom = LocalDate.now().minusMonths(months).withDayOfMonth(1);
        LocalDate dateTo = LocalDate.now();
        return metricsRepository.findTrendData(campusId, dateFrom, dateTo)
                .stream()
                .map(m -> new MetricsTrendPoint(
                        m.getMetricDate(),
                        m.getEnergyKwh(),
                        m.getWaterLiters(),
                        m.getWasteKg(),
                        m.getCarbonKgCo2e(),
                        m.getSustainabilityScore()
                ))
                .collect(Collectors.toList());
    }

    public Map<String, BigDecimal> getHeatmapData(UUID campusId) {
        LocalDate dateFrom = LocalDate.now().minusDays(365);
        List<SustainabilityMetrics> rawData = metricsRepository.findHeatmapData(campusId, dateFrom);
        Map<String, BigDecimal> heatmap = new LinkedHashMap<>();
        for (SustainabilityMetrics row : rawData) {
            String date = row.getMetricDate().toString();
            BigDecimal score = row.getSustainabilityScore();
            heatmap.put(date, score);
        }
        return heatmap;
    }

    @Cacheable(value = "peer-comparison", key = "#campusId + '-' + #periodDays")
    public Map<String, Object> getPeerComparison(UUID campusId, int periodDays) {
        LocalDate dateTo = LocalDate.now();
        LocalDate dateFrom = dateTo.minusDays(periodDays);
        List<Object[]> res = metricsRepository.findPeerComparisonRaw(campusId, dateFrom, dateTo);
        Map<String, Object> map = new LinkedHashMap<>();
        if (res == null || res.isEmpty() || res.get(0)[0] == null) {
            map.put("hasData", false);
            return map;
        }
        Object[] row = res.get(0);
        map.put("hasData", true);
        map.put("avgCarbonKgCo2e", toBigDecimal(row[0]));
        map.put("avgEnergyKwh", toBigDecimal(row[1]));
        map.put("avgWaterLiters", toBigDecimal(row[2]));
        map.put("avgWasteKg", toBigDecimal(row[3]));
        return map;
    }

    @Transactional
    @CacheEvict(value = {"dashboard-kpis", "metrics-trends"}, allEntries = true)
    public SustainabilityMetrics recordMetrics(SustainabilityMetrics metrics) {
        log.info("Recording sustainability metrics for campus: {}", metrics.getCampus().getId());
        // Calculate sustainability score
        BigDecimal score = calculateSustainabilityScore(metrics);
        metrics.setSustainabilityScore(score);
        return metricsRepository.save(metrics);
    }

    /**
     * Proprietary sustainability score algorithm (0-100):
     * - Energy efficiency (30 points): lower kWh per sqm = higher score
     * - Water conservation (25 points): lower liters per student = higher score
     * - Waste management (20 points): lower waste kg per student = higher score
     * - Carbon footprint (25 points): lower CO2e = higher score
     */
    private BigDecimal calculateSustainabilityScore(SustainabilityMetrics metrics) {
        // Simplified scoring — real implementation uses campus benchmarks
        double energyScore = 30.0 - Math.min(30.0, metrics.getEnergyKwh().doubleValue() / 2000.0);
        double waterScore = 25.0 - Math.min(25.0, metrics.getWaterLiters().doubleValue() / 50000.0);
        double wasteScore = 20.0 - Math.min(20.0, metrics.getWasteKg().doubleValue() / 100.0);
        double carbonScore = 25.0 - Math.min(25.0, metrics.getCarbonKgCo2e().doubleValue() / 1000.0);
        double total = Math.max(0, energyScore + waterScore + wasteScore + carbonScore);
        return BigDecimal.valueOf(Math.min(100.0, total));
    }

    public List<MetricsTrendPoint> getProjections(UUID campusId, int months, double solarPct, double fleetPct) {
        log.info("Requesting ML forecast from AI Service for campus {}", campusId);
        List<MetricsTrendPoint> historical = getMonthlyTrends(campusId, 12);
        
        if (historical.isEmpty()) {
            return List.of();
        }

        List<Map<String, Object>> histPayload = historical.stream().map((p) -> {
            Map<String, Object> map = new LinkedHashMap<>();
            // Use integer representation for month_index (e.g. 202606)
            map.put("month_index", p.date().getYear() * 12 + p.date().getMonthValue());
            map.put("energy_kwh", p.energyKwh());
            map.put("water_liters", p.waterLiters());
            map.put("waste_kg", p.wasteKg());
            map.put("carbon_kg", p.carbonKgCo2e());
            return map;
        }).collect(Collectors.toList());

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("historical_data", histPayload);
        payload.put("months_to_predict", months);
        payload.put("solar_pct", solarPct);
        payload.put("fleet_pct", fleetPct);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("X-API-Key", aiServiceApiKey);
        
        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(payload, headers);

        try {
            ResponseEntity<List> response = restTemplate.postForEntity(
                    aiServiceUrl + "/api/v1/metrics/forecast",
                    entity,
                    List.class
            );

            List<Map<String, Object>> forecasts = response.getBody();
            if (forecasts != null) {
                return forecasts.stream().map(f -> {
                    int monthIdx = ((Number) f.get("month_index")).intValue();
                    int year = monthIdx / 12;
                    int month = monthIdx % 12;
                    if (month == 0) {
                        month = 12;
                        year -= 1;
                    }
                    LocalDate date = LocalDate.of(year, month, 1);
                    return new MetricsTrendPoint(
                            date,
                            BigDecimal.valueOf(((Number) f.get("energy_kwh")).doubleValue()),
                            BigDecimal.valueOf(((Number) f.get("water_liters")).doubleValue()),
                            BigDecimal.valueOf(((Number) f.get("waste_kg")).doubleValue()),
                            BigDecimal.valueOf(((Number) f.get("carbon_kg")).doubleValue()),
                            BigDecimal.valueOf(((Number) f.get("score")).doubleValue())
                    );
                }).collect(Collectors.toList());
            }
        } catch (Exception e) {
            log.error("Failed to fetch ML forecast from AI service: {}", e.getMessage());
            // Fallback to empty if ML fails
            return List.of();
        }
        return List.of();
    }

    @Transactional
    public void addMetricEntry(UUID campusId, LocalDate metricDate, BigDecimal energyKwh, BigDecimal waterLiters, BigDecimal wasteKg, User user, BigDecimal hvacLoadPct) {
        Campus campus = campusRepository.findById(campusId)
                .orElseThrow(() -> new ResourceNotFoundException("Campus not found"));

        BigDecimal carbonKgCo2e = energyKwh.multiply(BigDecimal.valueOf(0.4))
                .add(wasteKg.multiply(BigDecimal.valueOf(0.1)))
                .add(waterLiters.multiply(BigDecimal.valueOf(0.001)));

        // Basic sustainability score calculation
        BigDecimal sustainabilityScore = BigDecimal.valueOf(100)
                .subtract(carbonKgCo2e.divide(BigDecimal.valueOf(1000), 2, java.math.RoundingMode.HALF_UP));
        if (sustainabilityScore.compareTo(BigDecimal.ZERO) < 0) {
            sustainabilityScore = BigDecimal.ZERO;
        }

        Map<String, Object> metadata = new java.util.HashMap<>();
        if (hvacLoadPct != null) {
            metadata.put("hvacLoadPct", hvacLoadPct);
        }

        SustainabilityMetrics metrics = SustainabilityMetrics.builder()
                .campus(campus)
                .metricDate(metricDate) // Store exact date
                .energyKwh(energyKwh)
                .waterLiters(waterLiters)
                .wasteKg(wasteKg)
                .carbonKgCo2e(carbonKgCo2e)
                .sustainabilityScore(sustainabilityScore)
                .recordedBy(user)
                .metadata(metadata)
                .build();

        metricsRepository.save(metrics);
        log.info("Saved new metrics for campus {} on date {}", campusId, metricDate);
        
        checkRegulatoryLimits(campus);
    }
    
    private void checkRegulatoryLimits(Campus campus) {
        if (campus.getSettings() == null || !campus.getSettings().containsKey("regulatoryLimits")) {
            return;
        }
        Map<String, Object> limits = (Map<String, Object>) campus.getSettings().get("regulatoryLimits");
        
        DashboardKPIDto ytd = getDashboardKPIs(campus.getId(), 365);
        
        checkAndNotify(campus, "CO2 Emissions", ytd.totalCarbonKgCo2e(), limits.get("maxCarbonKgCo2e"));
        checkAndNotify(campus, "Energy Consumption", ytd.totalEnergyKwh(), limits.get("maxEnergyKwh"));
        checkAndNotify(campus, "Water Usage", ytd.totalWaterLiters(), limits.get("maxWaterLiters"));
        checkAndNotify(campus, "Waste Generation", ytd.totalWasteKg(), limits.get("maxWasteKg"));
    }
    
    private void checkAndNotify(Campus campus, String metricName, BigDecimal current, Object limitObj) {
        if (limitObj == null) return;
        BigDecimal limit = new BigDecimal(limitObj.toString());
        if (limit.compareTo(BigDecimal.ZERO) <= 0) return;
        
        double percentage = current.doubleValue() / limit.doubleValue();
        
        if (percentage >= 0.90) {
            String title = percentage >= 1.0 ? "Regulatory Violation: " + metricName : "Regulatory Warning: " + metricName;
            String message = String.format("Campus has reached %.1f%% of its annual regulatory limit for %s. (Current: %s, Limit: %s)", 
                    percentage * 100, metricName, current.setScale(0, java.math.RoundingMode.HALF_UP), limit);
            
            NotificationType type = percentage >= 1.0 ? NotificationType.ALERT : NotificationType.THRESHOLD_EXCEEDED;
            
            List<User> admins = userRepository.findAdminsByCampus(campus.getId());
            for (User admin : admins) {
                Notification notif = Notification.builder()
                        .user(admin)
                        .title(title)
                        .message(message)
                        .type(type)
                        .build();
                notificationRepository.save(notif);
            }
        }
    }
}

