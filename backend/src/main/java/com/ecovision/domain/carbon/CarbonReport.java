package com.ecovision.domain.carbon;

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
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "carbon_reports", indexes = {
        @Index(name = "idx_carbon_reports_user_id", columnList = "user_id"),
        @Index(name = "idx_carbon_reports_month", columnList = "report_month"),
        @Index(name = "idx_carbon_reports_campus", columnList = "campus_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CarbonReport {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "campus_id")
    private Campus campus;

    // Inputs
    @Column(name = "electricity_kwh", precision = 12, scale = 3)
    @Builder.Default
    private BigDecimal electricityKwh = BigDecimal.ZERO;

    @Column(name = "water_liters", precision = 14, scale = 3)
    @Builder.Default
    private BigDecimal waterLiters = BigDecimal.ZERO;

    @Column(name = "transport_car_km", precision = 10, scale = 3)
    @Builder.Default
    private BigDecimal transportCarKm = BigDecimal.ZERO;

    @Column(name = "transport_bus_km", precision = 10, scale = 3)
    @Builder.Default
    private BigDecimal transportBusKm = BigDecimal.ZERO;

    @Column(name = "transport_flight_km", precision = 10, scale = 3)
    @Builder.Default
    private BigDecimal transportFlightKm = BigDecimal.ZERO;

    @Column(name = "paper_kg", precision = 10, scale = 3)
    @Builder.Default
    private BigDecimal paperKg = BigDecimal.ZERO;

    @Column(name = "food_meat_kg", precision = 10, scale = 3)
    @Builder.Default
    private BigDecimal foodMeatKg = BigDecimal.ZERO;

    @Column(name = "food_veg_kg", precision = 10, scale = 3)
    @Builder.Default
    private BigDecimal foodVegKg = BigDecimal.ZERO;

    // Calculated outputs (kg CO2e)
    @Column(name = "total_carbon_kg", precision = 12, scale = 3, nullable = false)
    @Builder.Default
    private BigDecimal totalCarbonKg = BigDecimal.ZERO;

    @Column(name = "electricity_carbon_kg", precision = 12, scale = 3)
    @Builder.Default
    private BigDecimal electricityCarbonKg = BigDecimal.ZERO;

    @Column(name = "water_carbon_kg", precision = 12, scale = 3)
    @Builder.Default
    private BigDecimal waterCarbonKg = BigDecimal.ZERO;

    @Column(name = "transport_carbon_kg", precision = 12, scale = 3)
    @Builder.Default
    private BigDecimal transportCarbonKg = BigDecimal.ZERO;

    @Column(name = "waste_carbon_kg", precision = 12, scale = 3)
    @Builder.Default
    private BigDecimal wasteCarbonKg = BigDecimal.ZERO;

    @Column(name = "food_carbon_kg", precision = 12, scale = 3)
    @Builder.Default
    private BigDecimal foodCarbonKg = BigDecimal.ZERO;

    // AI Output
    @Type(JsonBinaryType.class)
    @Column(columnDefinition = "jsonb")
    @Builder.Default
    private List<Map<String, Object>> recommendations = new ArrayList<>();

    @Column(name = "ai_insights", columnDefinition = "TEXT")
    private String aiInsights;

    @Type(JsonBinaryType.class)
    @Column(name = "peer_comparison", columnDefinition = "jsonb")
    @Builder.Default
    private Map<String, Object> peerComparison = new HashMap<>();

    @Column(name = "report_month", nullable = false)
    private LocalDate reportMonth;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;
}
