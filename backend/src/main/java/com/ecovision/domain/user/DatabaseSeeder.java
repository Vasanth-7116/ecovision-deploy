package com.ecovision.domain.user;

import com.ecovision.domain.campus.Campus;
import com.ecovision.domain.campus.CampusRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@RequiredArgsConstructor
@Slf4j
public class DatabaseSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final CampusRepository campusRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(String... args) throws Exception {
        if (campusRepository.count() == 0) {
            log.info("Seeding default Campus...");
            Campus campus = Campus.builder()
                    .name("North Campus")
                    .code("NORTH-001")
                    .address("123 Eco Way, Innovation City")
                    .studentCount(12500)
                    .totalAreaSqm(java.math.BigDecimal.valueOf(450000.0))
                    .build();
            campusRepository.save(campus);
        }

        if (userRepository.count() == 0) {
            log.info("Seeding default Admin User...");
            Campus defaultCampus = campusRepository.findAll().get(0);
            
            User admin = User.builder()
                    .email("admin@ecovision.ai")
                    .passwordHash(passwordEncoder.encode("Admin@123456"))
                    .fullName("Admin User")
                    .role(UserRole.ADMIN)
                    .authProvider(AuthProvider.LOCAL)
                    .campus(defaultCampus)
                    .hasOnboarded(true)
                    .build();
                    
            userRepository.save(admin);
            log.info("Default Admin User seeded successfully. (admin@ecovision.ai / Admin@123456)");
        }
    }
}
