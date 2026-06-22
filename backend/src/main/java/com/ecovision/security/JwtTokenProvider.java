package com.ecovision.security;

import com.ecovision.config.JwtConfig;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import io.jsonwebtoken.security.SignatureException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;
import org.springframework.util.ResourceUtils;

import jakarta.annotation.PostConstruct;
import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.security.*;
import java.security.interfaces.RSAPrivateKey;
import java.security.interfaces.RSAPublicKey;
import java.security.spec.PKCS8EncodedKeySpec;
import java.security.spec.X509EncodedKeySpec;
import java.time.Duration;
import java.util.Base64;
import java.util.Date;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

@Slf4j
@Component
@RequiredArgsConstructor
public class JwtTokenProvider {

    private static final String BLACKLIST_PREFIX = "jwt:blacklist:";
    private static final String ROLE_CLAIM = "role";
    private static final String JTI_CLAIM = Claims.ID;

    private final JwtConfig jwtConfig;
    private final StringRedisTemplate redisTemplate;

    private RSAPrivateKey privateKey;
    private RSAPublicKey publicKey;

    @PostConstruct
    public void init() {
        try {
            privateKey = loadPrivateKey(jwtConfig.getPrivateKeyPath());
            publicKey = loadPublicKey(jwtConfig.getPublicKeyPath());
            log.info("JWT RSA keys loaded successfully");
        } catch (Exception e) {
            log.error("Failed to load JWT RSA keys – generating ephemeral keys for development", e);
            try {
                KeyPairGenerator gen = KeyPairGenerator.getInstance("RSA");
                gen.initialize(2048, new SecureRandom());
                KeyPair pair = gen.generateKeyPair();
                privateKey = (RSAPrivateKey) pair.getPrivate();
                publicKey = (RSAPublicKey) pair.getPublic();
            } catch (NoSuchAlgorithmException ex) {
                throw new IllegalStateException("RSA algorithm not available", ex);
            }
        }
    }

    // ─── Token Generation ────────────────────────────────────────────────────

    public String generateAccessToken(UserDetails userDetails) {
        String role = userDetails.getAuthorities().stream()
            .findFirst()
            .map(a -> a.getAuthority().replace("ROLE_", ""))
            .orElse("STUDENT");

        Date now = new Date();
        Date expiresAt = new Date(now.getTime() +
            jwtConfig.getAccessTokenTtlMinutes() * 60 * 1000);

        return Jwts.builder()
            .subject(userDetails.getUsername())
            .issuer(jwtConfig.getIssuer())
            .id(UUID.randomUUID().toString())
            .claim(ROLE_CLAIM, role)
            .issuedAt(now)
            .expiration(expiresAt)
            .signWith(privateKey, Jwts.SIG.RS256)
            .compact();
    }

    public String generateRefreshToken() {
        return UUID.randomUUID().toString() + "-" + UUID.randomUUID().toString();
    }

    public String hashToken(String token) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(token.getBytes());
            return Base64.getUrlEncoder().withoutPadding().encodeToString(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 not available", e);
        }
    }

    // ─── Token Validation ────────────────────────────────────────────────────

    public boolean validateToken(String token) {
        try {
            Claims claims = extractAllClaims(token);
            // Check blacklist in Redis
            String jti = claims.getId();
            if (jti != null) {
                Boolean blacklisted = redisTemplate.hasKey(BLACKLIST_PREFIX + jti);
                if (Boolean.TRUE.equals(blacklisted)) {
                    log.debug("JWT {} is blacklisted", jti);
                    return false;
                }
            }
            return true;
        } catch (ExpiredJwtException e) {
            log.debug("JWT token expired");
            return false;
        } catch (SignatureException e) {
            log.warn("JWT signature validation failed");
            return false;
        } catch (MalformedJwtException e) {
            log.warn("JWT token malformed");
            return false;
        } catch (UnsupportedJwtException e) {
            log.warn("JWT token unsupported");
            return false;
        } catch (Exception e) {
            log.warn("JWT validation error: {}", e.getMessage());
            return false;
        }
    }

    // ─── Claim Extraction ────────────────────────────────────────────────────

    public String extractEmail(String token) {
        return extractAllClaims(token).getSubject();
    }

    public String extractJti(String token) {
        return extractAllClaims(token).getId();
    }

    public String extractRole(String token) {
        return extractAllClaims(token).get(ROLE_CLAIM, String.class);
    }

    public Date extractExpiration(String token) {
        return extractAllClaims(token).getExpiration();
    }

    public Claims extractAllClaims(String token) {
        return Jwts.parser()
            .verifyWith(publicKey)
            .build()
            .parseSignedClaims(token)
            .getPayload();
    }

    // ─── Redis Blacklist ─────────────────────────────────────────────────────

    public void blacklistToken(String jti, Duration ttl) {
        if (jti == null || jti.isBlank()) return;
        redisTemplate.opsForValue().set(
            BLACKLIST_PREFIX + jti,
            "1",
            ttl.toSeconds(),
            TimeUnit.SECONDS
        );
        log.debug("Blacklisted JWT jti={} for {}s", jti, ttl.toSeconds());
    }

    public void blacklistTokenFromString(String token) {
        try {
            Claims claims = extractAllClaims(token);
            String jti = claims.getId();
            Date expiry = claims.getExpiration();
            if (jti != null && expiry != null) {
                long remainingSeconds = Math.max(0,
                    (expiry.getTime() - System.currentTimeMillis()) / 1000);
                blacklistToken(jti, Duration.ofSeconds(remainingSeconds));
            }
        } catch (Exception e) {
            log.debug("Could not blacklist token (may be already expired): {}", e.getMessage());
        }
    }

    // ─── PEM Key Loading ─────────────────────────────────────────────────────

    private RSAPrivateKey loadPrivateKey(String path) throws Exception {
        String pem = readPemFile(path);
        pem = pem.replace("-----BEGIN PRIVATE KEY-----", "")
                 .replace("-----END PRIVATE KEY-----", "")
                 .replace("-----BEGIN RSA PRIVATE KEY-----", "")
                 .replace("-----END RSA PRIVATE KEY-----", "")
                 .replaceAll("\\s+", "");
        byte[] decoded = Base64.getDecoder().decode(pem);
        PKCS8EncodedKeySpec spec = new PKCS8EncodedKeySpec(decoded);
        KeyFactory kf = KeyFactory.getInstance("RSA");
        return (RSAPrivateKey) kf.generatePrivate(spec);
    }

    private RSAPublicKey loadPublicKey(String path) throws Exception {
        String pem = readPemFile(path);
        pem = pem.replace("-----BEGIN PUBLIC KEY-----", "")
                 .replace("-----END PUBLIC KEY-----", "")
                 .replaceAll("\\s+", "");
        byte[] decoded = Base64.getDecoder().decode(pem);
        X509EncodedKeySpec spec = new X509EncodedKeySpec(decoded);
        KeyFactory kf = KeyFactory.getInstance("RSA");
        return (RSAPublicKey) kf.generatePublic(spec);
    }

    private String readPemFile(String path) throws IOException {
        if (path.startsWith("classpath:")) {
            File file = ResourceUtils.getFile(path);
            return Files.readString(file.toPath());
        }
        return Files.readString(java.nio.file.Path.of(path));
    }
}
