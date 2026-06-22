package com.ecovision.domain.user;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;
import java.util.List;

@Repository
public interface UserRepository extends JpaRepository<User, UUID> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    Optional<User> findByEmailVerificationToken(String token);

    @Query("SELECT u FROM User u JOIN FETCH u.campus WHERE u.email = :email")
    Optional<User> findByEmailWithCampus(@Param("email") String email);

    @Query("SELECT u FROM User u WHERE u.isActive = true ORDER BY u.createdAt DESC")
    org.springframework.data.domain.Page<User> findAllActive(org.springframework.data.domain.Pageable pageable);

    @Query("SELECT u FROM User u WHERE u.campus.id = :campusId AND u.role = 'ADMIN'")
    List<User> findAdminsByCampus(@Param("campusId") UUID campusId);

    @Modifying
    @Query("UPDATE User u SET u.failedLoginAttempts = 0, u.lockedUntil = null WHERE u.id = :id")
    void resetLoginAttempts(@Param("id") UUID id);

    @Modifying
    @Query("UPDATE User u SET u.isActive = :active WHERE u.id = :id")
    void updateActiveStatus(@Param("id") UUID id, @Param("active") boolean active);
}
