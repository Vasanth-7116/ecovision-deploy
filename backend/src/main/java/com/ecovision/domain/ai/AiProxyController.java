package com.ecovision.domain.ai;

import com.ecovision.integration.ai.AIServiceClient;
import com.ecovision.shared.response.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/ai")
@RequiredArgsConstructor
public class AiProxyController {

    private final AIServiceClient aiServiceClient;
    private final RestTemplate restTemplate;

    @Value("${app.ai-service.url:http://localhost:8001}")
    private String aiServiceUrl;

    @Value("${app.ai-service.api-key:eco_svc_k_9f8b2c4d5e6a7b8c9d0e1f2a3b4c5d6e}")
    private String aiServiceApiKey;

    public record WasteRecommendRequest(double plasticKg, double paperKg, double foodKg, double eWasteKg, double hazardousKg, double otherKg) {}

    @PostMapping("/waste/recommendations")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getWasteRecommendations(@RequestBody WasteRecommendRequest request) {
        Map<String, Object> response = aiServiceClient.analyzeWaste(
                request.plasticKg(), request.paperKg(), request.foodKg(),
                request.eWasteKg(), request.hazardousKg(), request.otherKg());
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PostMapping(value = "/waste/analyze-image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> analyzeWasteImage(@RequestParam("file") MultipartFile file) throws IOException {
        String url = aiServiceUrl + "/api/v1/vision/analyze-waste";

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);
        headers.set("X-API-Key", aiServiceApiKey);

        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        body.add("file", new ByteArrayResource(file.getBytes()) {
            @Override
            public String getFilename() {
                return file.getOriginalFilename() != null ? file.getOriginalFilename() : "image.jpg";
            }
        });

        HttpEntity<MultiValueMap<String, Object>> requestEntity = new HttpEntity<>(body, headers);

        try {
            ResponseEntity<String> response = restTemplate.exchange(url, HttpMethod.POST, requestEntity, String.class);
            return ResponseEntity.status(response.getStatusCode()).body(response.getBody());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("success", false, "message", "Failed to analyze image"));
        }
    }
}

