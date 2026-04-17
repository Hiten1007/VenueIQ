# ============================================
# VenueIQ — Production Dockerfile
# Multi-stage build for minimal image size
# ============================================
FROM node:18-alpine AS base

# Security: run as non-root user
RUN addgroup -g 1001 -S venueiq && \
    adduser -S venueiq -u 1001

WORKDIR /app

# Install dependencies first (layer caching)
COPY package*.json ./
RUN npm ci --only=production && npm cache clean --force

# Copy application code
COPY src/ ./src/
COPY public/ ./public/

# Security: remove unnecessary files
RUN rm -rf /tmp/* /var/cache/apk/*

# Switch to non-root user
USER venueiq

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/api/health || exit 1

# Start application
CMD ["node", "src/server.js"]
