# ============================================================
# EcoVision AI — Frontend Dockerfile
# Multi-stage build: Node.js builder → Nginx runtime
# ============================================================

# ─── Stage 1: Build ──────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

# Install dependencies first (cached layer)
COPY package.json package-lock.json ./

# Install dependencies (using npm install instead of ci to avoid cross-platform lockfile issues with esbuild)
RUN npm install --no-audit --no-fund

# Copy source files
COPY . .

# Build the production bundle
ARG VITE_API_BASE_URL=http://localhost:8080
ARG VITE_AI_SERVICE_URL=http://localhost:8001
ARG VITE_APP_NAME="EcoVision AI"
ARG VITE_APP_VERSION=1.0.0

ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ENV VITE_AI_SERVICE_URL=$VITE_AI_SERVICE_URL
ENV VITE_APP_NAME=$VITE_APP_NAME
ENV VITE_APP_VERSION=$VITE_APP_VERSION

RUN npm run build

# ─── Stage 2: Nginx Runtime ──────────────────────────────────
FROM nginx:1.27-alpine AS runtime

# Remove default nginx content and config
RUN rm -rf /usr/share/nginx/html/* \
    && rm -f /etc/nginx/conf.d/default.conf

# Copy custom nginx config
COPY nginx.conf /etc/nginx/nginx.conf

# Copy built assets from builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

# Create nginx PID directory with correct permissions
RUN mkdir -p /var/run \
    && chown -R nginx:nginx /var/run \
    && chown -R nginx:nginx /usr/share/nginx/html \
    && chown -R nginx:nginx /var/cache/nginx \
    && chown -R nginx:nginx /var/log/nginx \
    && touch /var/run/nginx.pid \
    && chown nginx:nginx /var/run/nginx.pid

# Add healthcheck
HEALTHCHECK \
  --interval=30s \
  --timeout=5s \
  --start-period=10s \
  --retries=3 \
  CMD wget -qO- http://localhost:80/health || exit 1

EXPOSE 80

USER nginx

CMD ["nginx", "-g", "daemon off;"]
