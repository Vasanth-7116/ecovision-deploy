package com.ecovision.domain.auth;

import com.ecovision.domain.campus.CampusRepository;
import com.ecovision.domain.user.User;
import com.ecovision.domain.user.UserRepository;
import com.ecovision.domain.user.UserRole;
import com.ecovision.security.JwtService;
import com.ecovision.shared.exception.AuthenticationException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthService {

    private final UserRepository userRepository;
    private final CampusRepository campusRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;

    private final OAuth2CallbackTokenRepository tokenRepository;

    @Transactional
    public AuthRequests.AuthResponse register(AuthRequests.RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new AuthenticationException("Email is already registered");
        }

        var user = User.builder()
                .fullName(request.getFullName())
                .email(request.getEmail())
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .role(UserRole.STUDENT) // Default role
                .isActive(true)
                .isEmailVerified(true) // Skip email verification for simplicity
                .build();

        // Assign default campus if available
        campusRepository.findByCode("MAIN").ifPresent(user::setCampus);

        userRepository.save(user);
        
        var jwtToken = jwtService.generateToken(user);
        var refreshToken = jwtService.generateToken(new HashMap<>(), user); // In real app, make a distinct refresh token
        
        return buildAuthResponse(user, jwtToken, refreshToken);
    }

    public AuthRequests.AuthResponse login(AuthRequests.LoginRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword())
        );
        var user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new AuthenticationException("Invalid email or password"));

        var jwtToken = jwtService.generateToken(user);
        var refreshToken = jwtService.generateToken(new HashMap<>(), user);

        return buildAuthResponse(user, jwtToken, refreshToken);
    }

    @Transactional
    public AuthRequests.AuthResponse exchangeOAuth2Code(AuthRequests.OAuth2ExchangeRequest request) {
        OAuth2CallbackToken token = tokenRepository.findById(request.getCode())
                .orElseThrow(() -> new AuthenticationException("Invalid or expired code"));

        if (token.getExpiresAt().isBefore(java.time.OffsetDateTime.now())) {
            tokenRepository.delete(token);
            throw new AuthenticationException("Code has expired");
        }

        User user = token.getUser();
        
        // Code is single-use
        tokenRepository.delete(token);

        var jwtToken = jwtService.generateToken(user);
        var refreshToken = jwtService.generateToken(new HashMap<>(), user);

        return buildAuthResponse(user, jwtToken, refreshToken);
    }

    private AuthRequests.AuthResponse buildAuthResponse(User user, String accessToken, String refreshToken) {
        AuthRequests.AuthResponse response = new AuthRequests.AuthResponse();
        response.setAccessToken(accessToken);
        response.setRefreshToken(refreshToken);
        
        AuthRequests.UserDto dto = new AuthRequests.UserDto();
        dto.setId(user.getId().toString());
        dto.setEmail(user.getEmail());
        dto.setFullName(user.getFullName());
        dto.setRole(user.getRole().name());
        dto.setAvatarUrl(user.getAvatarUrl());
        if (user.getCampus() != null) {
            dto.setCampusId(user.getCampus().getId().toString());
        }
        dto.setHasOnboarded(user.isHasOnboarded());
        response.setUser(dto);
        
        return response;
    }

    public AuthRequests.UserDto getMe(User user) {
        AuthRequests.UserDto dto = new AuthRequests.UserDto();
        dto.setId(user.getId().toString());
        dto.setEmail(user.getEmail());
        dto.setFullName(user.getFullName());
        dto.setRole(user.getRole().name());
        dto.setAvatarUrl(user.getAvatarUrl());
        if (user.getCampus() != null) {
            dto.setCampusId(user.getCampus().getId().toString());
        }
        dto.setHasOnboarded(user.isHasOnboarded());
        return dto;
    }

    @Transactional
    public void completeOnboarding(User user) {
        user.setHasOnboarded(true);
        userRepository.save(user);
    }
}
