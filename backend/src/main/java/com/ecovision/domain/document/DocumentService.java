package com.ecovision.domain.document;

import com.ecovision.domain.user.User;
import com.ecovision.integration.ai.AIServiceClient;
import com.ecovision.shared.exception.DocumentProcessingException;
import com.ecovision.shared.exception.InvalidFileException;
import com.ecovision.shared.exception.ResourceNotFoundException;
import com.ecovision.shared.storage.FileStorageService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class DocumentService {

    private final DocumentRepository documentRepository;
    private final AIServiceClient aiServiceClient;
    private final FileStorageService fileStorageService;

    private static final List<String> ALLOWED_CONTENT_TYPES = List.of(
            "application/pdf",
            "text/plain",
            "text/markdown",
            "text/csv"
    );

    @Transactional
    public Document uploadDocument(MultipartFile file, User user) {
        if (file.isEmpty()) {
            throw new InvalidFileException("File is empty");
        }
        if (!ALLOWED_CONTENT_TYPES.contains(file.getContentType())) {
            throw new InvalidFileException("Invalid file type. Allowed: PDF, TXT, MD, CSV");
        }

        String uniqueFilename = UUID.randomUUID().toString() + "_" + file.getOriginalFilename();
        Document document = Document.builder()
                .originalFilename(file.getOriginalFilename())
                .filename(uniqueFilename)
                .contentType(file.getContentType())
                .sizeBytes(file.getSize())
                .uploadedBy(user)
                .campus(user.getCampus())
                .processingStatus(Document.ProcessingStatus.PENDING)
                .build();

        String filePath = fileStorageService.storeFile(file, uniqueFilename);
        document.setFilePath(filePath);

        String content;
        try {
            if ("application/pdf".equals(file.getContentType())) {
                try (org.apache.pdfbox.pdmodel.PDDocument pdfDoc = org.apache.pdfbox.Loader.loadPDF(file.getBytes())) {
                    org.apache.pdfbox.text.PDFTextStripper stripper = new org.apache.pdfbox.text.PDFTextStripper();
                    content = stripper.getText(pdfDoc);
                }
            } else {
                content = new String(file.getBytes());
            }
        } catch (Exception e) {
            throw new InvalidFileException("Failed to read file content");
        }

        Document saved = documentRepository.save(document);
        
        // Trigger async processing
        processDocumentAsync(saved.getId(), content, file.getOriginalFilename(), user.getCampus().getId().toString());

        return saved;
    }

    @Async("documentProcessingExecutor")
    @Transactional
    public void processDocumentAsync(UUID documentId, String content, String filename, String campusId) {
        log.info("Starting processing for document {}", documentId);
        try {
            // Update status to PROCESSING
            Document doc = documentRepository.findById(documentId).orElseThrow();
            doc.setProcessingStatus(Document.ProcessingStatus.PROCESSING);
            documentRepository.saveAndFlush(doc);

            // Very simple fallback chunking if AI service doesn't do raw ingest.
            // But we have `/api/v1/rag/ingest` and the AI service can handle raw or pre-chunked.
            // Let's pre-chunk simply here for demonstration:
            List<String> chunks = splitText(content, 1000);

            Map<String, Object> metadata = Map.of(
                    "campus_id", campusId,
                    "filename", filename,
                    "source", "user_upload"
            );

            aiServiceClient.ingestDocument(documentId.toString(), filename, chunks, metadata);

            doc.setProcessingStatus(Document.ProcessingStatus.COMPLETED);
            documentRepository.save(doc);
            log.info("Successfully processed document {}", documentId);

        } catch (Exception e) {
            log.error("Failed to process document {}: {}", documentId, e.getMessage());
            documentRepository.findById(documentId).ifPresent(doc -> {
                doc.setProcessingStatus(Document.ProcessingStatus.FAILED);
                doc.setErrorMessage(e.getMessage());
                documentRepository.save(doc);
            });
        }
    }

    public Page<Document> getCampusDocuments(UUID campusId, Pageable pageable) {
        return documentRepository.findByCampusIdOrderByCreatedAtDesc(campusId, pageable);
    }

    @Transactional
    public void deleteDocument(UUID id, User user) {
        Document doc = documentRepository.findByIdAndCampusId(id, user.getCampus().getId())
                .orElseThrow(() -> new ResourceNotFoundException("Document", id.toString()));
        
        // Delete from DB
        documentRepository.delete(doc);
        
        // Delete from File System
        fileStorageService.deleteFile(doc.getFilePath());
        
        // Async delete embeddings
        try {
            aiServiceClient.deleteDocumentEmbeddings(id.toString());
        } catch (Exception e) {
            log.warn("Failed to delete embeddings for doc {}: {}", id, e.getMessage());
        }
    }

    private List<String> splitText(String text, int maxChunkSize) {
        return IntStream.iterate(0, i -> i < text.length(), i -> i + maxChunkSize)
                .mapToObj(i -> text.substring(i, Math.min(i + maxChunkSize, text.length())))
                .collect(Collectors.toList());
    }
}
