package com.ecovision.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.servers.Server;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
public class OpenApiConfig {

    @Value("${app.name:EcoVision AI}")
    private String appName;

    @Bean
    public OpenAPI openAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title(appName + " — REST API")
                        .version("1.0.0")
                        .description("""
                                **EcoVision AI** — Smart Campus Sustainability Assistant
                                
                                AI-powered sustainability platform for colleges and universities.
                                Aligned with **SDG 7**, **SDG 11**, **SDG 12**, **SDG 13**.
                                
                                ## Authentication
                                Use `POST /api/v1/auth/login` to obtain an access token.
                                Include the token in the `Authorization: Bearer <token>` header.
                                
                                ## Rate Limits
                                - Auth endpoints: 5 req/min
                                - AI Chat: 20 req/min
                                - File Upload: 10 req/hour
                                - General: 60 req/min
                                """)
                        .contact(new Contact()
                                .name("EcoVision AI Team")
                                .email("dev@ecovision.ai")
                                .url("https://ecovision.ai"))
                        .license(new License()
                                .name("MIT License")
                                .url("https://opensource.org/licenses/MIT")))
                .servers(List.of(
                        new Server().url("http://localhost:8080").description("Local Development"),
                        new Server().url("https://api.ecovision.ai").description("Production")
                ))
                .addSecurityItem(new SecurityRequirement().addList("bearerAuth"))
                .components(new Components()
                        .addSecuritySchemes("bearerAuth", new SecurityScheme()
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")
                                .description("Enter your JWT access token")));
    }
}
