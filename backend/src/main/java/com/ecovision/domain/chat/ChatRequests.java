package com.ecovision.domain.chat;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

import java.util.List;
import java.util.Map;

public class ChatRequests {

    @Data
    public static class ChatMessageRequest {
        @NotBlank(message = "Message content is required")
        private String content;

        private boolean useRag = true;
    }

    @Data
    public static class ChatMessageResponse {
        private String content;
        private List<Map<String, Object>> sources;
    }
}
