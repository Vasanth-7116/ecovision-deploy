package com.ecovision.domain.document;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface DocumentRepository extends JpaRepository<Document, UUID> {
    Page<Document> findByCampusIdOrderByCreatedAtDesc(UUID campusId, Pageable pageable);
    Optional<Document> findByIdAndCampusId(UUID id, UUID campusId);
}
