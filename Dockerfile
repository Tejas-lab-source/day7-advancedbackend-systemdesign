# Step 1: build the page
FROM node:26.15.1-alpine AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY shared /app/shared
COPY frontend ./
RUN npm run build

# Step 2: the server. Node runs our TypeScript files directly, so there is no build step here.
FROM node:26.15.1-alpine
ENV NODE_ENV=production
WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY shared /app/shared
COPY backend ./
COPY --from=frontend /app/frontend/dist /app/frontend/dist
USER node
EXPOSE 4000
CMD ["node", "src/server.ts"]
