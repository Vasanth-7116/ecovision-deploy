package com.ecovision.domain.carbon;

import com.ecovision.domain.user.User;
import com.ecovision.integration.ai.AIServiceClient;
import com.ecovision.shared.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class CarbonService {

    private final CarbonReportRepository reportRepository;
    private final AIServiceClient aiServiceClient;

    /**
     * Emission factors (kg CO2e per unit) — based on IPCC / GHG Protocol
     */
    // India grid electricity emission factor (kg CO2e / kWh)
    private static final BigDecimal ELECTRICITY_FACTOR = new BigDecimal("0.82");
    // Water treatment emission factor (kg CO2e / liter)
    private static final BigDecimal WATER_FACTOR = new BigDecimal("0.000344");
    // Car (petrol, avg) kg CO2e / km
    private static final BigDecimal CAR_FACTOR = new BigDecimal("0.21");
    // Bus kg CO2e / km per passenger
    private static final BigDecimal BUS_FACTOR = new BigDecimal("0.089");
    // Flight kg CO2e / km per passenger (short-haul)
    private static final BigDecimal FLIGHT_FACTOR = new BigDecimal("0.255");
    // Paper kg CO2e / kg of paper
    private static final BigDecimal PAPER_FACTOR = new BigDecimal("1.84");
    // Meat kg CO2e / kg
    private static final BigDecimal MEAT_FACTOR = new BigDecimal("27.0");
    // Vegetarian food kg CO2e / kg
    private static final BigDecimal VEG_FACTOR = new BigDecimal("2.5");
    // Paper/organic waste to landfill kg CO2e / kg
    private static final BigDecimal WASTE_FACTOR = new BigDecimal("0.45");

    @Transactional
    public CarbonReport calculateAndSave(CarbonCalculationRequest req, User user) {
        // Calculate per-category emissions
        BigDecimal elecCarbon = req.getElectricityKwh().multiply(ELECTRICITY_FACTOR).setScale(3, RoundingMode.HALF_UP);
        BigDecimal waterCarbon = req.getWaterLiters().multiply(WATER_FACTOR).setScale(3, RoundingMode.HALF_UP);
        BigDecimal transportCarbon = req.getTransportCarKm().multiply(CAR_FACTOR)
                .add(req.getTransportBusKm().multiply(BUS_FACTOR))
                .add(req.getTransportFlightKm().multiply(FLIGHT_FACTOR))
                .setScale(3, RoundingMode.HALF_UP);
        BigDecimal foodCarbon = req.getFoodMeatKg().multiply(MEAT_FACTOR)
                .add(req.getFoodVegKg().multiply(VEG_FACTOR))
                .setScale(3, RoundingMode.HALF_UP);
        BigDecimal wasteCarbon = req.getPaperKg().multiply(WASTE_FACTOR).setScale(3, RoundingMode.HALF_UP);
        BigDecimal total = elecCarbon.add(waterCarbon).add(transportCarbon)
                .add(foodCarbon).add(wasteCarbon).setScale(3, RoundingMode.HALF_UP);

        CarbonReport report = CarbonReport.builder()
                .user(user)
                .campus(user.getCampus())
                .electricityKwh(req.getElectricityKwh())
                .waterLiters(req.getWaterLiters())
                .transportCarKm(req.getTransportCarKm())
                .transportBusKm(req.getTransportBusKm())
                .transportFlightKm(req.getTransportFlightKm())
                .paperKg(req.getPaperKg())
                .foodMeatKg(req.getFoodMeatKg())
                .foodVegKg(req.getFoodVegKg())
                .totalCarbonKg(total)
                .electricityCarbonKg(elecCarbon)
                .waterCarbonKg(waterCarbon)
                .transportCarbonKg(transportCarbon)
                .wasteCarbonKg(wasteCarbon)
                .foodCarbonKg(foodCarbon)
                .reportMonth(req.getReportMonth())
                .build();

        // Add static peer comparison data
        report.setPeerComparison(Map.of(
                "campus_avg_kg", 850.0,
                "national_avg_kg", 1200.0,
                "your_total_kg", total.doubleValue(),
                "percentile", calculatePercentile(total.doubleValue())
        ));

        CarbonReport saved = reportRepository.save(report);

        // Async AI insights (don't block response)
        if (Boolean.TRUE.equals(req.getUseAiInsights())) {
            generateAIInsightsAsync(saved.getId(), total, elecCarbon, transportCarbon,
                    wasteCarbon, foodCarbon, waterCarbon, req.getReportMonth().toString());
        }

        log.info("Carbon report created: id={}, total={}kg CO2e, user={}",
                saved.getId(), total, user.getEmail());
        return saved;
    }

    @Async("aiTaskExecutor")
    public void generateAIInsightsAsync(UUID reportId, BigDecimal total, BigDecimal elec,
            BigDecimal transport, BigDecimal waste, BigDecimal food, BigDecimal water, String month) {
        try {
            Map<String, Object> insights = aiServiceClient.generateCarbonInsights(
                    total.doubleValue(), elec.doubleValue(), transport.doubleValue(),
                    waste.doubleValue(), food.doubleValue(), water.doubleValue(), month
            );

            reportRepository.findById(reportId).ifPresent(report -> {
                report.setAiInsights((String) insights.get("content"));
                reportRepository.save(report);
                log.info("AI insights saved for report: {}", reportId);
            });
        } catch (Exception e) {
            log.warn("Failed to generate AI insights for report {}: {}", reportId, e.getMessage());
        }
    }

    public Page<CarbonReport> getUserReports(UUID userId, Pageable pageable) {
        return reportRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable);
    }

    public CarbonReport getReport(UUID reportId, UUID userId) {
        return reportRepository.findByIdAndUserId(reportId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Carbon report", reportId.toString()));
    }

    @Transactional
    public void deleteReport(UUID reportId, User requestingUser) {
        CarbonReport report = reportRepository.findById(reportId)
                .orElseThrow(() -> new ResourceNotFoundException("Carbon report", reportId.toString()));
        // Only owner or admin can delete
        boolean isOwner = report.getUser().getId().equals(requestingUser.getId());
        boolean isAdmin = requestingUser.getRole().name().equals("ADMIN");
        if (!isOwner && !isAdmin) {
            throw new com.ecovision.shared.exception.AccessDeniedException("You can only delete your own reports");
        }
        reportRepository.delete(report);
        log.info("Carbon report deleted: {}", reportId);
    }

    public CarbonBenchmarkResponse getCampusBenchmark(UUID campusId, int months) {
        // Simplified benchmark — real implementation queries campus aggregate
        return new CarbonBenchmarkResponse(
                850.0, 1200.0, 680.0, "Top 30%"
        );
    }

    private int calculatePercentile(double totalKg) {
        // Based on typical campus carbon distribution
        if (totalKg < 300) return 85;
        if (totalKg < 600) return 70;
        if (totalKg < 900) return 50;
        if (totalKg < 1200) return 30;
        return 15;
    }
}
