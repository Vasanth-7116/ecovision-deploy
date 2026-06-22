package com.ecovision.domain.waste;

import com.ecovision.integration.ai.AIServiceClient;
import com.ecovision.domain.user.User;
import com.ecovision.shared.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class WasteService {

    private final WasteRecordRepository wasteRecordRepository;
    private final AIServiceClient aiServiceClient;

    // CO2 savings factors (kg CO2e saved per kg recycled vs landfill)
    private static final BigDecimal PLASTIC_CO2_SAVINGS  = new BigDecimal("1.5");
    private static final BigDecimal PAPER_CO2_SAVINGS    = new BigDecimal("0.9");
    private static final BigDecimal FOOD_CO2_SAVINGS     = new BigDecimal("0.6");
    private static final BigDecimal EWASTE_CO2_SAVINGS   = new BigDecimal("20.0");
    private static final BigDecimal HAZARDOUS_CO2_SAVINGS = new BigDecimal("3.0");
    // kg CO2e absorbed by one tree per year
    private static final BigDecimal CO2_PER_TREE_YEAR    = new BigDecimal("21.0");

    @Transactional
    public WasteRecord analyzeAndSave(WasteAnalysisRequest req, User user) {
        // Calculate environmental impact
        BigDecimal co2Saved = calculateCO2Savings(req);
        BigDecimal treesEquiv = co2Saved.divide(CO2_PER_TREE_YEAR, 3, RoundingMode.HALF_UP);
        BigDecimal recyclingScore = calculateRecyclingScore(req);

        WasteRecord record = WasteRecord.builder()
                .user(user)
                .campus(user.getCampus())
                .plasticKg(req.getPlasticKg())
                .paperKg(req.getPaperKg())
                .foodKg(req.getFoodKg())
                .eWasteKg(req.getEWasteKg())
                .hazardousKg(req.getHazardousKg())
                .otherKg(req.getOtherKg())
                .co2SavedKg(co2Saved)
                .treesEquivalent(treesEquiv)
                .recyclingImpactScore(recyclingScore)
                .build();

        // Get AI analysis
        if (Boolean.TRUE.equals(req.getRequestAiAnalysis())) {
            try {
                Map<String, Object> aiResult = aiServiceClient.analyzeWaste(
                        req.getPlasticKg().doubleValue(),
                        req.getPaperKg().doubleValue(),
                        req.getFoodKg().doubleValue(),
                        req.getEWasteKg().doubleValue(),
                        req.getHazardousKg().doubleValue(),
                        req.getOtherKg().doubleValue()
                );
                record.setAiClassification(Map.of(
                        "analysis", aiResult.getOrDefault("content", ""),
                        "confidence_scores", aiResult.getOrDefault("classification", Map.of())
                ));
                record.setDisposalRecommendations(buildDisposalRecommendations(req));
            } catch (Exception e) {
                log.warn("AI waste analysis failed, using defaults: {}", e.getMessage());
                record.setDisposalRecommendations(buildDisposalRecommendations(req));
            }
        }

        WasteRecord saved = wasteRecordRepository.save(record);
        log.info("Waste record created: id={}, total={}kg, co2_saved={}kg, user={}",
                saved.getId(), saved.getTotalKg(), co2Saved, user.getEmail());
        return saved;
    }

    public Page<WasteRecord> getUserRecords(UUID userId, Pageable pageable) {
        return wasteRecordRepository.findByUserIdOrderByRecordedAtDesc(userId, pageable);
    }

    public WasteRecord getRecord(UUID id, UUID userId) {
        return wasteRecordRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Waste record", id.toString()));
    }

    private BigDecimal calculateCO2Savings(WasteAnalysisRequest req) {
        return req.getPlasticKg().multiply(PLASTIC_CO2_SAVINGS)
                .add(req.getPaperKg().multiply(PAPER_CO2_SAVINGS))
                .add(req.getFoodKg().multiply(FOOD_CO2_SAVINGS))
                .add(req.getEWasteKg().multiply(EWASTE_CO2_SAVINGS))
                .add(req.getHazardousKg().multiply(HAZARDOUS_CO2_SAVINGS))
                .setScale(3, RoundingMode.HALF_UP);
    }

    private BigDecimal calculateRecyclingScore(WasteAnalysisRequest req) {
        BigDecimal total = req.getPlasticKg().add(req.getPaperKg()).add(req.getFoodKg())
                .add(req.getEWasteKg()).add(req.getHazardousKg()).add(req.getOtherKg());
        if (total.compareTo(BigDecimal.ZERO) == 0) return BigDecimal.valueOf(100);
        // Score based on recyclable fraction (plastic, paper, e-waste get full credit; food = composting)
        BigDecimal recyclable = req.getPlasticKg().add(req.getPaperKg()).add(req.getEWasteKg());
        BigDecimal compostable = req.getFoodKg().multiply(new BigDecimal("0.7")); // 70% can be composted
        BigDecimal score = recyclable.add(compostable).multiply(BigDecimal.valueOf(100))
                .divide(total, 2, RoundingMode.HALF_UP);
        return score.min(BigDecimal.valueOf(100));
    }

    private java.util.List<Map<String, Object>> buildDisposalRecommendations(WasteAnalysisRequest req) {
        java.util.List<Map<String, Object>> recs = new java.util.ArrayList<>();
        if (req.getPlasticKg().compareTo(BigDecimal.ZERO) > 0) {
            recs.add(Map.of("category", "Plastic", "method", "Segregate by resin code (1-7). Clean and dry before recycling. Soft plastics to dedicated bins.",
                    "icon", "package", "priority", "HIGH", "co2_saved_kg", req.getPlasticKg().multiply(PLASTIC_CO2_SAVINGS)));
        }
        if (req.getPaperKg().compareTo(BigDecimal.ZERO) > 0) {
            recs.add(Map.of("category", "Paper", "method", "Keep dry, remove staples and plastic covers. Bundle and deposit at paper recycling points.",
                    "icon", "file-text", "priority", "MEDIUM", "co2_saved_kg", req.getPaperKg().multiply(PAPER_CO2_SAVINGS)));
        }
        if (req.getFoodKg().compareTo(BigDecimal.ZERO) > 0) {
            recs.add(Map.of("category", "Food Waste", "method", "Compost organic matter in campus bio-digesters. Divert food surplus to food banks before disposal.",
                    "icon", "leaf", "priority", "MEDIUM", "co2_saved_kg", req.getFoodKg().multiply(FOOD_CO2_SAVINGS)));
        }
        if (req.getEWasteKg().compareTo(BigDecimal.ZERO) > 0) {
            recs.add(Map.of("category", "E-Waste", "method", "Never mix with general waste! Contact certified e-waste recycler (CPCB authorized). High recovery value.",
                    "icon", "cpu", "priority", "CRITICAL", "co2_saved_kg", req.getEWasteKg().multiply(EWASTE_CO2_SAVINGS)));
        }
        if (req.getHazardousKg().compareTo(BigDecimal.ZERO) > 0) {
            recs.add(Map.of("category", "Hazardous", "method", "Requires licensed hazardous waste handler. Segregate in labeled containers. Contact environmental compliance office.",
                    "icon", "alert-triangle", "priority", "CRITICAL", "co2_saved_kg", req.getHazardousKg().multiply(HAZARDOUS_CO2_SAVINGS)));
        }
        return recs;
    }
}
