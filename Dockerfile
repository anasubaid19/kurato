# syntax=docker/dockerfile:1
ARG BUN_VERSION=1.3.14

FROM oven/bun:${BUN_VERSION}-slim AS deps
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

# Hanya untuk membuat akun admin (sekali pakai), butuh source dan node_modules.
FROM deps AS admin
ENV DATA_DIR=/data
RUN mkdir /data && chown bun:bun /data
COPY tsconfig.json ./
COPY scripts ./scripts
COPY src ./src
USER bun
CMD ["bun", "scripts/create-admin.ts"]

FROM deps AS build
COPY . .
RUN bun run build

FROM oven/bun:${BUN_VERSION}-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3000 \
    DATA_DIR=/data
RUN mkdir /data && chown bun:bun /data
COPY --from=build /app/.output ./.output
USER bun
VOLUME /data
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s \
  CMD ["bun", "-e", "const r = await fetch(`http://127.0.0.1:${process.env.PORT}/`); process.exit(r.ok ? 0 : 1)"]
CMD ["bun", ".output/server/index.mjs"]
