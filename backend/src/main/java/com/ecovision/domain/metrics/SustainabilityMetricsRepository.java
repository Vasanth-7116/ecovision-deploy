package com.ecovision.domain.metrics;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Repository
public interface SustainabilityMetricsRepository extends JpaRepository<SustainabilityMetrics, UUID> {

    List<SustainabilityMetrics> findByCampusIdAndMetricDateBetweenOrderByMetricDateAsc(
        UUID campusId, LocalDate startDate, LocalDate endDate);

    @Query("""
        SELECT 
            AVG(m.energyKwh),
            AVG(m.waterLiters),
            AVG(m.wasteKg),
            AVG(m.carbonKgCo2e),
            AVG(m.sustainabilityScore),
            SUM(m.energyKwh),
            SUM(m.waterLiters),
            SUM(m.wasteKg),
            SUM(m.carbonKgCo2e)
        FROM SustainabilityMetrics m
        WHERE m.campus.id = :campusId
          AND m.metricDate BETWEEN :startDate AND :endDate
        """)
    List<Object[]> findDashboardKPIsRaw(
        @Param("campusId") UUID campusId,
        @Param("startDate") LocalDate startDate,
        @Param("endDate") LocalDate endDate);

    @Query("""
        SELECT m FROM SustainabilityMetrics m
        WHERE m.campus.id = :campusId
          AND m.metricDate BETWEEN :startDate AND :endDate
        ORDER BY m.metricDate ASC
        """)
    List<SustainabilityMetrics> findTrendData(
        @Param("campusId") UUID campusId,
        @Param("startDate") LocalDate startDate,
        @Param("endDate") LocalDate endDate);

    @Query("""
        SELECT m FROM SustainabilityMetrics m
        WHERE m.campus.id = :campusId
          AND m.metricDate >= :since
        ORDER BY m.metricDate ASC
        """)
    List<SustainabilityMetrics> findHeatmapData(
        @Param("campusId") UUID campusId,
        @Param("since") LocalDate since);

    Page<SustainabilityMetrics> findByCampusIdOrderByMetricDateDesc(UUID campusId, Pageable pageable);

    @Query("""
        SELECT 
            AVG(m.carbonKgCo2e),
            AVG(m.energyKwh),
            AVG(m.waterLiters),
            AVG(m.wasteKg)
        FROM SustainabilityMetrics m
        WHERE m.metricDate BETWEEN :startDate AND :endDate
          AND m.campus.id != :excludeCampusId
        """)
    List<Object[]> findPeerComparisonRaw(
        @Param("excludeCampusId") UUID excludeCampusId,
        @Param("startDate") LocalDate startDate,
        @Param("endDate") LocalDate endDate);
}
