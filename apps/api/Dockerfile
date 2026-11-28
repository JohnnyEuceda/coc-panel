# Contexto de construcción: la raíz del repositorio (ver docker-compose.yml)

# ---------- Etapa 1: compilar y probar ----------
FROM node:20-alpine AS build
WORKDIR /app
COPY apps/api/package.json apps/api/package-lock.json ./
RUN npm ci
COPY apps/api/tsconfig.json apps/api/tsconfig.build.json ./
COPY apps/api/src ./src
RUN npm run typecheck && npm test && npm run build

# ---------- Etapa 2: imagen de ejecución ----------
FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production \
    MIGRATIONS_DIR=/app/db/migrations \
    SEEDS_DIR=/app/db/seeds
COPY apps/api/package.json apps/api/package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist
COPY db ./db
USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]
