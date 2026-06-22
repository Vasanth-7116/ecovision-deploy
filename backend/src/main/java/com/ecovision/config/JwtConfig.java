package com.ecovision.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Data
@Component
@ConfigurationProperties(prefix = "ecovision.jwt")
public class JwtConfig {

    /**
     * Path to RSA private key PEM file (PKCS#8 format).
     * Example: classpath:keys/private.pem
     */
    private String privateKeyPath = "classpath:keys/private.pem";

    /**
     * Path to RSA public key PEM file.
     * Example: classpath:keys/public.pem
     */
    private String publicKeyPath = "classpath:keys/public.pem";

    /**
     * Access token lifetime in minutes. Default: 15.
     */
    private long accessTokenTtlMinutes = 15;

    /**
     * Refresh token lifetime in days. Default: 7.
     */
    private long refreshTokenTtlDays = 7;

    /**
     * JWT issuer claim value.
     */
    private String issuer = "ecovision-api";

    /**
     * Cookie name for storing refresh token.
     */
    private String refreshTokenCookieName = "ecovision_refresh";

    /**
     * Cookie domain (null = current domain).
     */
    private String cookieDomain;
}
