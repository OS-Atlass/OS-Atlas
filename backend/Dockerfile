# Use Node.js 20 LTS as base image
FROM node:20-slim

# Set working directory
WORKDIR /app

# Install dependencies for building native modules (needed for bcrypt, etc.)
RUN apt-get update && apt-get install -y \
    python3 \
    make \
    g++ \
    && rm -rf /var/lib/apt/lists/*

# Copy package files first for better caching
COPY package*.json ./
COPY tsconfig.json ./

# Install dependencies with npm ci (faster and more reliable)
RUN npm ci --prefer-offline --no-audit

# Copy source code
COPY . .

# Build TypeScript to dist/
RUN npm run build

# Remove dev dependencies to reduce image size
RUN npm prune --production && npm cache clean --force

# Expose port (Cloud Run will set PORT env var, default to 8080)
ENV PORT=8080
EXPOSE 8080

# Health check (simplified for ES modules)
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
  CMD node --input-type=module -e "import('node:http').then(m => {const req = m.default.get('http://localhost:' + (process.env.PORT || 8080) + '/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)}); req.on('error', () => process.exit(1));})"

# Start the application
CMD ["node", "dist/server.js"]

