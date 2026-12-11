FROM oven/bun:1-slim AS builder
WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY tsconfig.json vite.config.ts index.html screen.html ./
COPY scripts ./scripts
COPY src ./src
RUN bun run build

# Reinstall runtime-only dependencies for a lean final stage
RUN rm -rf node_modules && bun install --frozen-lockfile --production

FROM oven/bun:1-slim AS runner
WORKDIR /app

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000

COPY --from=builder --chown=bun:bun /app/package.json ./
COPY --from=builder --chown=bun:bun /app/node_modules ./node_modules
COPY --from=builder --chown=bun:bun /app/dist ./dist
COPY --from=builder --chown=bun:bun /app/src/server ./src/server
COPY --from=builder --chown=bun:bun /app/src/shared ./src/shared

RUN mkdir -p /app/logs && chown bun:bun /app/logs

USER bun
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD ["bun", "-e", "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/screen-status').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]

CMD ["bun", "run", "src/server/index.ts"]
