
FROM node:26-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/dashboard/package.json apps/dashboard/package.json
COPY packages/contracts/package.json packages/contracts/package.json
COPY packages/flag-engine/package.json packages/flag-engine/package.json
COPY apps/api/package.json apps/api/package.json
COPY packages/sdk/package.json packages/sdk/package.json
RUN npm ci
FROM node:26-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build -w @squidflag/dashboard
FROM node:26-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=4001
ENV HOSTNAME=0.0.0.0
RUN addgroup -S app && adduser -S -G app app
COPY --chown=app:app --from=builder /app/apps/dashboard/.next/standalone ./
COPY --chown=app:app --from=builder /app/apps/dashboard/.next/static ./apps/dashboard/.next/static
COPY --chown=app:app --from=builder /app/apps/dashboard/public ./apps/dashboard/public
COPY --chown=app:app --from=builder /app/apps/dashboard/entrypoint.mjs ./apps/dashboard/entrypoint.mjs
USER app
EXPOSE 4001
CMD ["node", "apps/dashboard/entrypoint.mjs"]
