FROM node:22-alpine AS builder
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

FROM node:22-alpine
WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci --omit=dev
COPY server/ ./
COPY --from=builder /app/client/dist ./public
COPY --from=builder /app/client/src/data ./shared

EXPOSE 3000
ENV NODE_ENV=production
CMD ["node", "index.js"]
