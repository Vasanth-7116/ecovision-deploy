package com.ecovision.domain.document;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface DocumentChunkRepository extends JpaRepository<DocumentChunk, UUID> {

    List<DocumentChunk> findByDocumentIdOrderByChunkIndex(UUID documentId);

    @Query("SELECT COUNT(c) FROM DocumentChunk c WHERE c.document.id = :documentId")
    int countByDocumentId(@Param("documentId") UUID documentId);

    @Modifying
    @Query("DELETE FROM DocumentChunk c WHERE c.document.id = :documentId")
    void deleteAllByDocumentId(@Param("documentId") UUID documentId);

    @Query("SELECT c FROM DocumentChunk c WHERE c.chromaId IN :chromaIds")
    List<DocumentChunk> findByChromaIdIn(@Param("chromaIds") List<String> chromaIds);
}
