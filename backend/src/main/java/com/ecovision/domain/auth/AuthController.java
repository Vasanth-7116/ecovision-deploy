package com.ecovision.domain.auth;

import com.ecovision.shared.response.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<AuthRequests.AuthResponse>> register(
            @Valid @RequestBody AuthRequests.RegisterRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success(authService.register(request), "Registration successful"));
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthRequests.AuthResponse>> login(
            @Valid @RequestBody AuthRequests.LoginRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success(authService.login(request), "Login successful"));
    }

    @PostMapping("/oauth2/exchange")
    public ResponseEntity<ApiResponse<AuthRequests.AuthResponse>> exchangeOAuth2Code(
            @Valid @RequestBody AuthRequests.OAuth2ExchangeRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success(authService.exchangeOAuth2Code(request), "OAuth2 login successful"));
    }

    @org.springframework.web.bind.annotation.GetMapping("/me")
    public ResponseEntity<ApiResponse<AuthRequests.UserDto>> getMe(
            @org.springframework.security.core.annotation.AuthenticationPrincipal com.ecovision.domain.user.User user
    ) {
        return ResponseEntity.ok(ApiResponse.success(authService.getMe(user)));
    }

    @org.springframework.web.bind.annotation.PatchMapping("/me/onboarding")
    public ResponseEntity<ApiResponse<Void>> completeOnboarding(
            @org.springframework.security.core.annotation.AuthenticationPrincipal com.ecovision.domain.user.User user
    ) {
        authService.completeOnboarding(user);
        return ResponseEntity.ok(ApiResponse.success(null, "Onboarding completed"));
    }
}
