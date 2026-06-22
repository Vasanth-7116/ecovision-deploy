package com.ecovision.domain.document;

import com.ecovision.domain.user.User;
import com.ecovision.security.CurrentUser;
import com.ecovision.shared.response.ApiResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/documents")
@RequiredArgsConstructor
@Slf4j
public class DocumentController {

    private final DocumentService documentService;

    @PostMapping(value = "/upload", consumes = "multipart/form-data")
    @PreAuthorize("hasAnyAuthority('ADMIN', 'SUSTAINABILITY_OFFICER', 'FACULTY')")
    public ResponseEntity<ApiResponse<Document>> uploadDocument(
            @RequestParam("file") MultipartFile file,
            @CurrentUser User currentUser) {
        log.info("Document upload request from user: {}", currentUser.getEmail());
        Document document = documentService.uploadDocument(file, currentUser);
        return ResponseEntity.ok(ApiResponse.success(document, "Document uploaded and processing started"));
    }

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Page<Document>>> getDocuments(
            @CurrentUser User currentUser,
            @PageableDefault(size = 10, sort = "createdAt") Pageable pageable) {
        Page<Document> docs = documentService.getCampusDocuments(currentUser.getCampus().getId(), pageable);
        return ResponseEntity.ok(ApiResponse.success(docs));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('ADMIN', 'SUSTAINABILITY_OFFICER')")
    public ResponseEntity<ApiResponse<Void>> deleteDocument(
            @PathVariable UUID id,
            @CurrentUser User currentUser) {
        documentService.deleteDocument(id, currentUser);
        return ResponseEntity.ok(ApiResponse.success(null, "Document deleted successfully"));
    }
}
