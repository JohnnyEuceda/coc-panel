# Contexto de construcción: la raíz del repositorio (ver docker-compose.yml)
# Backend en 4 capas: coc-panel.domain, coc-panel.applications,
# coc-panel.infrastructure y coc-panel.API (punto de entrada).

# ---------- Etapa 1: compilar y probar ----------
FROM node:20-alpine AS build
WORKDIR /app
COPY backend/package.json backend/package-lock.json ./
RUN npm ci
COPY backend/tsconfig.json backend/tsconfig.build.json backend/arquitectura.test.ts ./
COPY backend/coc-panel.domain ./coc-panel.domain
COPY backend/coc-panel.applications ./coc-panel.applications
COPY backend/coc-panel.infrastructure ./coc-panel.infrastructure
COPY backend/coc-panel.API ./coc-panel.API
RUN npm run typecheck && npm test && npm run build

# ---------- Etapa 2: imagen de ejecución ----------
FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production \
    MIGRATIONS_DIR=/app/db/migrations \
    SEEDS_DIR=/app/db/seeds
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist
COPY db ./db
USER node
EXPOSE 3000
CMD ["node", "dist/coc-panel.API/main.js"]