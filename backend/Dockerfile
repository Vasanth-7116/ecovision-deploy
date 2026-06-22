# ============================================================
# EcoVision AI — Backend Dockerfile
# Multi-stage build: Maven builder → JRE runtime
# ============================================================

# ─── Stage 1: Build ──────────────────────────────────────────
FROM maven:3.9-eclipse-temurin-21 AS builder

WORKDIR /build

COPY pom.xml .
RUN mvn dependency:go-offline -B --no-transfer-progress

COPY src ./src
RUN mvn clean package -DskipTests -B --no-transfer-progress

# ─── Stage 2: Runtime ────────────────────────────────────────
FROM eclipse-temurin:21-jre-alpine AS runtime

RUN apk add --no-cache curl dumb-init tzdata bash \
    && rm -rf /var/cache/apk/*

ENV TZ=Asia/Kolkata

RUN addgroup -g 1001 -S ecovision \
    && adduser  -u 1001 -S ecovision -G ecovision

WORKDIR /app
RUN chown ecovision:ecovision /app

COPY --from=builder --chown=ecovision:ecovision /build/target/ecovision-backend.jar app.jar

# Create keys directory (keys injected at runtime via entrypoint)
RUN mkdir -p /app/keys && chown ecovision:ecovision /app/keys

# Entrypoint script: writes PEM keys from env vars before starting Spring
COPY --chown=ecovision:ecovision docker-entrypoint.sh /app/docker-entrypoint.sh
RUN chmod +x /app/docker-entrypoint.sh

USER ecovision

ENV JAVA_OPTS="\
  -server \
  -XX:+UseZGC \
  -XX:MaxRAMPercentage=75.0 \
  -XX:InitialRAMPercentage=50.0 \
  -XX:+UseStringDeduplication \
  -XX:+OptimizeStringConcat \
  -Djava.security.egd=file:/dev/./urandom \
  -Dspring.backgroundpreinitializer.ignore=true \
  -Dfile.encoding=UTF-8 \
  -Duser.timezone=Asia/Kolkata"

ENV SPRING_PROFILES_ACTIVE=prod

EXPOSE 8080

HEALTHCHECK \
  --interval=30s \
  --timeout=10s \
  --start-period=60s \
  --retries=3 \
  CMD curl -f http://localhost:8080/actuator/health || exit 1

ENTRYPOINT ["/app/docker-entrypoint.sh"]
