package com.ecovision.domain.report;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface ReportRepository extends JpaRepository<Report, UUID> {
    Page<Report> findByCampusIdOrderByCreatedAtDesc(UUID campusId, Pageable pageable);
    Optional<Report> findByIdAndCampusId(UUID id, UUID campusId);
}
