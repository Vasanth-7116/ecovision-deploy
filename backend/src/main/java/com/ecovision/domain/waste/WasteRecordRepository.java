package com.ecovision.domain.waste;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface WasteRecordRepository extends JpaRepository<WasteRecord, UUID> {
    Page<WasteRecord> findByUserIdOrderByRecordedAtDesc(UUID userId, Pageable pageable);
    Optional<WasteRecord> findByIdAndUserId(UUID id, UUID userId);
    Page<WasteRecord> findByCampusIdOrderByRecordedAtDesc(UUID campusId, Pageable pageable);
}
