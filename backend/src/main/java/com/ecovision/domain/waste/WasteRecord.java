package com.ecovision.domain.waste;

import com.ecovision.domain.campus.Campus;
import com.ecovision.domain.user.User;
import io.hypersistence.utils.hibernate.type.json.JsonBinaryType;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.Type;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "waste_records", indexes = {
        @Index(name = "idx_waste_records_user_id", columnList = "user_id"),
        @Index(name = "idx_waste_records_campus_id", columnList = "campus_id"),
        @Index(name = "idx_waste_records_date", columnList = "recorded_at")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WasteRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "campus_id")
    private Campus campus;

    // Waste inputs (kg)
    @Column(name = "plastic_kg", precision = 10, scale = 3)
    @Builder.Default
    private BigDecimal plasticKg = BigDecimal.ZERO;

    @Column(name = "paper_kg", precision = 10, scale = 3)
    @Builder.Default
    private BigDecimal paperKg = BigDecimal.ZERO;

    @Column(name = "food_kg", precision = 10, scale = 3)
    @Builder.Default
    private BigDecimal foodKg = BigDecimal.ZERO;

    @Column(name = "e_waste_kg", precision = 10, scale = 3)
    @Builder.Default
    private BigDecimal eWasteKg = BigDecimal.ZERO;

    @Column(name = "hazardous_kg", precision = 10, scale = 3)
    @Builder.Default
    private BigDecimal hazardousKg = BigDecimal.ZERO;

    @Column(name = "other_kg", precision = 10, scale = 3)
    @Builder.Default
    private BigDecimal otherKg = BigDecimal.ZERO;

    // AI analysis results
    @Type(JsonBinaryType.class)
    @Column(name = "ai_classification", columnDefinition = "jsonb")
    @Builder.Default
    private Map<String, Object> aiClassification = new HashMap<>();

    @Type(JsonBinaryType.class)
    @Column(name = "disposal_recommendations", columnDefinition = "jsonb")
    @Builder.Default
    private List<Map<String, Object>> disposalRecommendations = new ArrayList<>();

    @Column(name = "recycling_impact_score", precision = 5, scale = 2)
    private BigDecimal recyclingImpactScore;

    @Column(name = "co2_saved_kg", precision = 10, scale = 3)
    @Builder.Default
    private BigDecimal co2SavedKg = BigDecimal.ZERO;

    @Column(name = "trees_equivalent", precision = 10, scale = 3)
    @Builder.Default
    private BigDecimal treesEquivalent = BigDecimal.ZERO;

    @Column(name = "recorded_at", nullable = false)
    @Builder.Default
    private OffsetDateTime recordedAt = OffsetDateTime.now();

    /**
     * Calculate total waste (business method, not DB column — handled by DB trigger).
     */
    public BigDecimal getTotalKg() {
        return plasticKg.add(paperKg).add(foodKg)
                .add(eWasteKg).add(hazardousKg).add(otherKg);
    }
}
