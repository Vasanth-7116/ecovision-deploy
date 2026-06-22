package com.ecovision.domain.chat;

import com.ecovision.domain.user.User;
import com.ecovision.integration.ai.AIServiceClient;
import com.ecovision.shared.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class ChatService {

    private final ChatSessionRepository sessionRepository;
    private final ChatMessageRepository messageRepository;
    private final AIServiceClient aiServiceClient;

    @Transactional
    public ChatSession createSession(User user) {
        ChatSession session = ChatSession.builder()
                .user(user)
                .campus(user.getCampus())
                .title("New Conversation")
                .build();
        return sessionRepository.save(session);
    }

    public Page<ChatSession> getUserSessions(UUID userId, Pageable pageable) {
        return sessionRepository.findByUserIdOrderByUpdatedAtDesc(userId, pageable);
    }

    public ChatSession getSession(UUID sessionId, UUID userId) {
        return sessionRepository.findByIdAndUserId(sessionId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Chat session", sessionId.toString()));
    }

    @Transactional
    public ChatRequests.ChatMessageResponse sendMessage(UUID sessionId, ChatRequests.ChatMessageRequest request, User user) {
        ChatSession session = getSession(sessionId, user.getId());

        // 1. Save user message
        ChatMessage userMsg = ChatMessage.builder()
                .session(session)
                .role(ChatMessage.MessageRole.USER)
                .content(request.getContent())
                .build();
        session.getMessages().add(userMsg);
        
        // Update title if it's the first message
        if (session.getMessages().size() <= 2) { // Allow for a system greeting if we had one
            String title = request.getContent().length() > 30 
                    ? request.getContent().substring(0, 30) + "..." 
                    : request.getContent();
            session.setTitle(title);
        }

        // 2. Prepare conversation history for AI
        List<Map<String, String>> history = session.getMessages().stream()
                .map(m -> Map.of(
                        "role", m.getRole().name().toLowerCase(),
                        "content", m.getContent()
                ))
                .collect(Collectors.toList());

        // 3. Call AI Service
        Map<String, Object> aiResponse = aiServiceClient.chatComplete(
                sessionId.toString(),
                history,
                request.isUseRag(),
                0.3 // temperature
        );

        String aiContent = (String) aiResponse.get("content");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> sources = (List<Map<String, Object>>) aiResponse.get("sources");
        Integer tokens = (Integer) aiResponse.get("total_tokens");

        // 4. Save AI response
        ChatMessage assistantMsg = ChatMessage.builder()
                .session(session)
                .role(ChatMessage.MessageRole.ASSISTANT)
                .content(aiContent)
                .sources(sources)
                .tokensUsed(tokens)
                .build();
        session.getMessages().add(assistantMsg);

        sessionRepository.save(session);

        // 5. Build response
        ChatRequests.ChatMessageResponse res = new ChatRequests.ChatMessageResponse();
        res.setContent(aiContent);
        res.setSources(sources);
        return res;
    }

    @Transactional
    public void deleteSession(UUID sessionId, User user) {
        ChatSession session = getSession(sessionId, user.getId());
        sessionRepository.delete(session);
    }
}
