package com.ecovision.domain.chat;

import com.ecovision.domain.user.User;
import com.ecovision.security.CurrentUser;
import com.ecovision.shared.response.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/chat")
@RequiredArgsConstructor
@Slf4j
public class ChatController {

    private final ChatService chatService;

    @PostMapping("/sessions")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<ChatSession>> createSession(@CurrentUser User currentUser) {
        ChatSession session = chatService.createSession(currentUser);
        return ResponseEntity.ok(ApiResponse.success(session));
    }

    @GetMapping("/sessions")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Page<ChatSession>>> getSessions(
            @CurrentUser User currentUser,
            @PageableDefault(size = 20, sort = "updatedAt") Pageable pageable) {
        Page<ChatSession> sessions = chatService.getUserSessions(currentUser.getId(), pageable);
        return ResponseEntity.ok(ApiResponse.success(sessions));
    }

    @GetMapping("/sessions/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<ChatSession>> getSession(
            @PathVariable UUID id,
            @CurrentUser User currentUser) {
        ChatSession session = chatService.getSession(id, currentUser.getId());
        return ResponseEntity.ok(ApiResponse.success(session));
    }

    @PostMapping("/sessions/{id}/messages")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<ChatRequests.ChatMessageResponse>> sendMessage(
            @PathVariable UUID id,
            @Valid @RequestBody ChatRequests.ChatMessageRequest request,
            @CurrentUser User currentUser) {
        ChatRequests.ChatMessageResponse response = chatService.sendMessage(id, request, currentUser);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @DeleteMapping("/sessions/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Void>> deleteSession(
            @PathVariable UUID id,
            @CurrentUser User currentUser) {
        chatService.deleteSession(id, currentUser);
        return ResponseEntity.ok(ApiResponse.success(null, "Session deleted"));
    }
}
