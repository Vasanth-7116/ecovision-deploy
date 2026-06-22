package com.ecovision.domain.carbon;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface CarbonReportRepository extends JpaRepository<CarbonReport, UUID> {

    @Query("SELECT r FROM CarbonReport r WHERE r.user.id = :userId ORDER BY r.createdAt DESC")
    Page<CarbonReport> findByUserIdOrderByCreatedAtDesc(@Param("userId") UUID userId, Pageable pageable);

    @Query("SELECT r FROM CarbonReport r WHERE r.user.id = :userId AND r.reportMonth = :month")
    Optional<CarbonReport> findByUserIdAndReportMonth(@Param("userId") UUID userId, @Param("month") LocalDate month);

    @Query("SELECT r FROM CarbonReport r WHERE r.campus.id = :campusId ORDER BY r.reportMonth DESC")
    List<CarbonReport> findByCampusIdOrderByReportMonthDesc(@Param("campusId") UUID campusId);

    @Query("SELECT r FROM CarbonReport r WHERE r.id = :id AND r.user.id = :userId")
    Optional<CarbonReport> findByIdAndUserId(@Param("id") UUID id, @Param("userId") UUID userId);
}
