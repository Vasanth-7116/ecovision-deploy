package com.ecovision.domain.auth;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;

@Repository
public interface OAuth2CallbackTokenRepository extends JpaRepository<OAuth2CallbackToken, String> {
    void deleteByExpiresAtBefore(OffsetDateTime now);
}
