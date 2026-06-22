package com.ecovision.domain.auth;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface RefreshTokenRepository extends JpaRepository<RefreshToken, UUID> {

    Optional<RefreshToken> findByTokenHash(String tokenHash);

    @Modifying
    @Query("""
        UPDATE RefreshToken t
        SET t.revokedAt = :revokedAt
        WHERE t.user.id = :userId AND t.revokedAt IS NULL
        """)
    int revokeAllByUserId(
        @Param("userId") UUID userId,
        @Param("revokedAt") OffsetDateTime revokedAt);

    @Modifying
    @Query("""
        UPDATE RefreshToken t
        SET t.revokedAt = :revokedAt
        WHERE t.tokenHash = :tokenHash AND t.revokedAt IS NULL
        """)
    int revokeByTokenHash(
        @Param("tokenHash") String tokenHash,
        @Param("revokedAt") OffsetDateTime revokedAt);

    @Modifying
    @Query("DELETE FROM RefreshToken t WHERE t.expiresAt < :cutoff")
    int deleteExpiredTokens(@Param("cutoff") OffsetDateTime cutoff);

    @Query("SELECT COUNT(t) FROM RefreshToken t WHERE t.user.id = :userId AND t.revokedAt IS NULL AND t.expiresAt > :now")
    long countActiveByUserId(@Param("userId") UUID userId, @Param("now") OffsetDateTime now);
}
