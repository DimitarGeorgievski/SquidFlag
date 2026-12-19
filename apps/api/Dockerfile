
FROM node:26-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/dashboard/package.json apps/dashboard/package.json
COPY packages/contracts/package.json packages/contracts/package.json
COPY packages/flag-engine/package.json packages/flag-engine/package.json
COPY packages/sdk/package.json packages/sdk/package.json
RUN npm ci
COPY . .
RUN npm run db:generate -w @squidflag/api
RUN npm run build:packages
RUN npm run build -w @squidflag/api
FROM node:26-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/dashboard/package.json apps/dashboard/package.json
COPY packages/contracts/package.json packages/contracts/package.json
COPY packages/flag-engine/package.json packages/flag-engine/package.json
COPY packages/sdk/package.json packages/sdk/package.json
RUN npm ci --omit=dev --omit=optional --workspace=@squidflag/api --include-workspace-root
RUN addgroup -S app && adduser -S -G app app
COPY --chown=app:app --from=builder /app/apps/api/dist apps/api/dist
COPY --chown=app:app --from=builder /app/apps/api/generated apps/api/generated
COPY --chown=app:app --from=builder /app/packages/contracts/dist packages/contracts/dist
COPY --chown=app:app --from=builder /app/packages/flag-engine/dist packages/flag-engine/dist
USER app
EXPOSE 3000
CMD ["sh", "-c", "if [ \"$APP_ROLE\" = \"evaluator\" ]; then exec node apps/api/dist/src/main-evaluator.js; else exec node apps/api/dist/src/main.js; fi"]
