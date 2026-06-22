package com.ecovision.security;

import com.ecovision.domain.auth.OAuth2CallbackToken;
import com.ecovision.domain.auth.OAuth2CallbackTokenRepository;
import com.ecovision.domain.user.AuthProvider;
import com.ecovision.domain.user.User;
import com.ecovision.domain.user.UserRepository;
import com.ecovision.domain.user.UserRole;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.time.OffsetDateTime;
import java.util.UUID;

@Component
@RequiredArgsConstructor
@Slf4j
public class OAuth2LoginSuccessHandler implements AuthenticationSuccessHandler {

    private final UserRepository userRepository;
    private final OAuth2CallbackTokenRepository tokenRepository;

    @Value("${ecovision.mail.base-url:http://localhost:5173}")
    private String frontendUrl;

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response,
                                        Authentication authentication) throws IOException, ServletException {
        
        OAuth2User oAuth2User = (OAuth2User) authentication.getPrincipal();
        
        String email = oAuth2User.getAttribute("email");
        String name = oAuth2User.getAttribute("name");
        String picture = oAuth2User.getAttribute("picture");
        String providerId = oAuth2User.getAttribute("sub");

        log.info("OAuth2 login success for email: {}", email);

        User user = userRepository.findByEmail(email).orElse(null);
        
        if (user == null) {
            // New user via Google
            user = User.builder()
                    .email(email)
                    .fullName(name != null ? name : "Unknown")
                    .avatarUrl(picture)
                    .authProvider(AuthProvider.GOOGLE)
                    .providerId(providerId)
                    .role(UserRole.STUDENT)
                    .isActive(true)
                    .isEmailVerified(true)
                    .hasOnboarded(false)
                    .build();
            userRepository.save(user);
            log.info("Created new user via Google OAuth2: {}", email);
        } else {
            // Existing user
            if (user.getAuthProvider() == AuthProvider.LOCAL) {
                // Link account
                user.setAuthProvider(AuthProvider.GOOGLE);
                user.setProviderId(providerId);
                if (user.getAvatarUrl() == null) {
                    user.setAvatarUrl(picture);
                }
                userRepository.save(user);
                log.info("Linked existing LOCAL account to Google OAuth2 for email: {}", email);
            }
        }

        // Generate opaque short-lived code (valid for 30 seconds)
        String opaqueCode = UUID.randomUUID().toString().replace("-", "");
        OAuth2CallbackToken callbackToken = OAuth2CallbackToken.builder()
                .code(opaqueCode)
                .user(user)
                .expiresAt(OffsetDateTime.now().plusSeconds(30))
                .build();
        tokenRepository.save(callbackToken);

        // Redirect to frontend with the opaque code
        String targetUrl = frontendUrl + "/oauth/callback?code=" + opaqueCode;
        response.sendRedirect(targetUrl);
    }
}
