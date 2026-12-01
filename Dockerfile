# syntax=docker/dockerfile:1
# Panel web del SIVEA (Vue). Se compila y se sirve con Caddy, que además
# hace de proxy hacia la API (/api, /sanctum) y saca el certificado HTTPS.

FROM node:24.12-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
# npm 10 falla con este árbol de dependencias (bug de arborist "edgesOut"); npm 11 no
RUN npm install -g npm@11 && npm ci --no-audit --no-fund
COPY . .
# Mismo dominio que la API: las peticiones van a /api/v1 y no hay CORS de por medio
ARG VITE_API_URL=/api/v1
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

FROM caddy:2.10-alpine
COPY --from=build /app/dist /srv
