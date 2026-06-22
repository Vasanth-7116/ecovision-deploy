package com.ecovision;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.context.annotation.Bean;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableCaching
@EnableJpaAuditing(dateTimeProviderRef = "auditingDateTimeProvider")
@EnableAsync
@EnableScheduling
public class EcoVisionApplication {

    public static void main(String[] args) {
        // Enable Virtual Threads (Project Loom) for Spring MVC
        System.setProperty("spring.threads.virtual.enabled", "true");
        SpringApplication.run(EcoVisionApplication.class, args);
    }

    @Bean
    public org.springframework.data.auditing.DateTimeProvider auditingDateTimeProvider() {
        return () -> java.util.Optional.of(java.time.OffsetDateTime.now());
    }
}
