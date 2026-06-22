package com.ecovision.domain.document;

import com.ecovision.shared.audit.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

import java.util.UUID;

import java.time.OffsetDateTime;
import org.hibernate.annotations.CreationTimestamp;

@Entity
@Table(
    name = "document_chunks",
    indexes = {
        @Index(name = "idx_chunks_document_id", columnList = "document_id"),
        @Index(name = "idx_chunks_chroma_id", columnList = "chroma_id")
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DocumentChunk {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "document_id", nullable = false)
    private Document document;

    @Column(name = "chunk_index", nullable = false)
    private Integer chunkIndex;

    @Column(name = "chunk_text", nullable = false, columnDefinition = "TEXT")
    private String chunkText;

    @Column(name = "token_count")
    private Integer tokenCount;


    @Column(name = "chroma_id", length = 255)
    private String chromaId;

    @Column(name = "page_number")
    private Integer pageNumber;

    @Column(name = "start_char")
    private Integer startOffset;

    @Column(name = "end_char")
    private Integer endOffset;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;
}
