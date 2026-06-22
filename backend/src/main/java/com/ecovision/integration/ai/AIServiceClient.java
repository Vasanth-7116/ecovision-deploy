package com.ecovision.integration.ai;

import com.ecovision.shared.exception.AIServiceException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.client.ResourceAccessException;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Component
@RequiredArgsConstructor
@Slf4j
public class AIServiceClient {

    private final RestTemplate restTemplate;

    @Value("${app.ai-service.url:http://localhost:8001}")
    private String aiServiceUrl;

    @Value("${app.ai-service.api-key:eco_svc_k_9f8b2c4d5e6a7b8c9d0e1f2a3b4c5d6e}")
    private String aiServiceApiKey;

    @Value("${app.ai-service.timeout-seconds:30}")
    private int timeoutSeconds;

    private HttpHeaders buildHeaders() {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("X-API-Key", aiServiceApiKey);
        return headers;
    }

    /**
     * Send a chat message to the AI service and get a complete response.
     */
    @SuppressWarnings("unchecked")
    public Map<String, Object> chatComplete(String sessionId, List<Map<String, String>> messages,
            boolean useRag, double temperature) {
        String url = aiServiceUrl + "/api/v1/chat/complete";
        Map<String, Object> body = new HashMap<>();
        body.put("session_id", sessionId);
        body.put("messages", messages);
        body.put("use_rag", useRag);
        body.put("temperature", temperature);
        body.put("max_tokens", 2048);

        try {
            ResponseEntity<Map> response = restTemplate.exchange(
                    url, HttpMethod.POST,
                    new HttpEntity<>(body, buildHeaders()),
                    Map.class
            );
            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                return response.getBody();
            }
            throw new AIServiceException("AI service returned status: " + response.getStatusCode());
        } catch (ResourceAccessException e) {
            log.error("AI service unreachable at {}: {}", url, e.getMessage());
            throw new AIServiceException("AI service is temporarily unavailable. Please try again.");
        } catch (Exception e) {
            log.error("AI service call failed: {}", e.getMessage(), e);
            throw new AIServiceException("Failed to process AI request: " + e.getMessage());
        }
    }

    /**
     * Analyze waste data and get AI-powered classification and recommendations.
     */
    @SuppressWarnings("unchecked")
    public Map<String, Object> analyzeWaste(double plastic, double paper, double food,
            double eWaste, double hazardous, double other) {
        String url = aiServiceUrl + "/api/v1/chat/analyze/waste";
        Map<String, Object> body = new HashMap<>();
        body.put("plastic_kg", plastic);
        body.put("paper_kg", paper);
        body.put("food_kg", food);
        body.put("e_waste_kg", eWaste);
        body.put("hazardous_kg", hazardous);
        body.put("other_kg", other);

        try {
            ResponseEntity<Map> response = restTemplate.exchange(
                    url, HttpMethod.POST,
                    new HttpEntity<>(body, buildHeaders()),
                    Map.class
            );
            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                return (Map<String, Object>) response.getBody().get("data");
            }
            throw new AIServiceException("Waste analysis failed with status: " + response.getStatusCode());
        } catch (ResourceAccessException e) {
            log.warn("AI service unreachable for waste analysis, returning default response");
            return getDefaultWasteResponse();
        }
    }

    /**
     * Generate AI insights for a carbon report.
     */
    @SuppressWarnings("unchecked")
    public Map<String, Object> generateCarbonInsights(double total, double elec, double transport,
            double waste, double food, double water, String month) {
        String url = aiServiceUrl + "/api/v1/chat/analyze/carbon";
        Map<String, Object> body = new HashMap<>();
        body.put("total_carbon_kg", total);
        body.put("electricity_carbon_kg", elec);
        body.put("transport_carbon_kg", transport);
        body.put("waste_carbon_kg", waste);
        body.put("food_carbon_kg", food);
        body.put("water_carbon_kg", water);
        body.put("report_month", month);

        try {
            ResponseEntity<Map> response = restTemplate.exchange(
                    url, HttpMethod.POST,
                    new HttpEntity<>(body, buildHeaders()),
                    Map.class
            );
            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                return (Map<String, Object>) response.getBody().get("data");
            }
            throw new AIServiceException("Carbon insights failed");
        } catch (Exception e) {
            log.warn("Failed to generate carbon insights: {}", e.getMessage());
            return Map.of("content", "AI insights temporarily unavailable. Review your carbon breakdown above for key improvement areas.");
        }
    }

    /**
     * Ingest document chunks into the RAG vector store.
     */
    @SuppressWarnings("unchecked")
    public Map<String, Object> ingestDocument(String documentId, String filename,
            List<String> chunks, Map<String, Object> metadata) {
        String url = aiServiceUrl + "/api/v1/rag/ingest";
        Map<String, Object> body = new HashMap<>();
        body.put("document_id", documentId);
        body.put("filename", filename);
        body.put("chunks", chunks);
        body.put("metadata", metadata);

        try {
            ResponseEntity<Map> response = restTemplate.exchange(
                    url, HttpMethod.POST,
                    new HttpEntity<>(body, buildHeaders()),
                    Map.class
            );
            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                return response.getBody();
            }
            throw new AIServiceException("Document ingestion failed");
        } catch (Exception e) {
            log.error("Document ingestion failed for {}: {}", documentId, e.getMessage());
            throw new AIServiceException("Failed to process document for AI indexing");
        }
    }

    /**
     * Delete document embeddings from the vector store.
     */
    public void deleteDocumentEmbeddings(String documentId) {
        String url = aiServiceUrl + "/api/v1/rag/documents/" + documentId;
        try {
            restTemplate.exchange(url, HttpMethod.DELETE, new HttpEntity<>(buildHeaders()), Void.class);
            log.info("Deleted embeddings for document: {}", documentId);
        } catch (Exception e) {
            log.warn("Failed to delete embeddings for document {}: {}", documentId, e.getMessage());
        }
    }

    private Map<String, Object> getDefaultWasteResponse() {
        return Map.of(
                "content", "Waste analysis temporarily unavailable. General recommendation: separate recyclables from organic waste and ensure proper e-waste disposal.",
                "recycling_score", 50,
                "classification", Map.of("plastic", 0.8, "paper", 0.9, "food", 0.7),
                "co2_saved_kg", 0.0,
                "trees_equivalent", 0.0
        );
    }
}

