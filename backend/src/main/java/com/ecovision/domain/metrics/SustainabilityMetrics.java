package com.ecovision.domain.metrics;

import com.ecovision.domain.campus.Campus;
import com.ecovision.domain.user.User;
import io.hypersistence.utils.hibernate.type.json.JsonBinaryType;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.Type;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "sustainability_metrics", indexes = {
        @Index(name = "idx_metrics_campus_date", columnList = "campus_id, metric_date"),
        @Index(name = "idx_metrics_date", columnList = "metric_date"),
        @Index(name = "idx_metrics_recorded_by", columnList = "recorded_by")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SustainabilityMetrics {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "campus_id", nullable = false)
    private Campus campus;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "recorded_by")
    private User recordedBy;

    @Column(name = "metric_date", nullable = false)
    private LocalDate metricDate;

    @Column(name = "energy_kwh", precision = 12, scale = 3)
    @Builder.Default
    private BigDecimal energyKwh = BigDecimal.ZERO;

    @Column(name = "water_liters", precision = 14, scale = 3)
    @Builder.Default
    private BigDecimal waterLiters = BigDecimal.ZERO;

    @Column(name = "waste_kg", precision = 10, scale = 3)
    @Builder.Default
    private BigDecimal wasteKg = BigDecimal.ZERO;

    @Column(name = "carbon_kg_co2e", precision = 12, scale = 3)
    @Builder.Default
    private BigDecimal carbonKgCo2e = BigDecimal.ZERO;

    @Column(name = "renewable_energy_pct", precision = 5, scale = 2)
    @Builder.Default
    private BigDecimal renewableEnergyPct = BigDecimal.ZERO;

    @Column(name = "sustainability_score", precision = 5, scale = 2)
    private BigDecimal sustainabilityScore;

    @Type(JsonBinaryType.class)
    @Column(columnDefinition = "jsonb")
    @Builder.Default
    private Map<String, Object> metadata = new HashMap<>();

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;
}
