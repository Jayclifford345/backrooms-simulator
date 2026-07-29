# syntax=docker/dockerfile:1.7

# Two images from one file, matching the two halves of the architecture:
#
#   sim  — the authoritative world. A long-lived Node process that owns the
#          simulation, persists it, and serves WebSocket frames. This is the one
#          that must not be casually restarted.
#   web  — nginx serving the built viewer, proxying /ws and /api through to sim.
#
# Keeping them separate is not ceremony: it means `docker compose restart web`
# leaves the descent running, which is the whole point of the design.

# ---------------------------------------------------------------------------
# deps — install once, share with both builds
# ---------------------------------------------------------------------------
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# `npm ci` for a reproducible tree from the lockfile.
RUN npm ci


# ---------------------------------------------------------------------------
# build — the viewer bundle and the server bundle
# ---------------------------------------------------------------------------
FROM node:22-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package.json package-lock.json tsconfig.json vite.config.ts vitest.config.ts index.html ./
COPY src ./src
COPY scripts ./scripts

# Typecheck and validate content as part of the image build. A container that
# builds but whose content graph is broken — an exit pointing at a level that does
# not exist, a missing attribution — would fail hours later at runtime, so it is
# worth catching here.
RUN npx tsc -b --noEmit \
 && npx tsx scripts/validate.ts

# dist/        the viewer (static)
# dist-server/ the sim, bundled to one .mjs so the runtime image needs no tsx and
#              no dev dependencies. Bundling also compiles away the `const enum`
#              in the chunk code, which Node's native type stripping cannot handle.
RUN npm run build && npm run build:server


# ---------------------------------------------------------------------------
# prod-deps — runtime dependencies only
# ---------------------------------------------------------------------------
FROM node:22-alpine AS prod-deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force


# ---------------------------------------------------------------------------
# sim — the authoritative simulation server
# ---------------------------------------------------------------------------
FROM node:22-alpine AS sim
WORKDIR /app
ENV NODE_ENV=production \
    SIM_PORT=8787 \
    SIM_STATE_DIR=/state

COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist-server ./dist-server
COPY package.json ./

# The state directory is created and owned before the volume is mounted, so a
# named volume inherits that ownership and the unprivileged user can write its
# snapshots. Getting this wrong is the classic "container starts, then cannot save"
# failure, and it only shows up on the first snapshot a minute later.
RUN mkdir -p /state && chown -R node:node /state /app
USER node

EXPOSE 8787

# The sim already answers /api/status, so the healthcheck is a real readiness
# signal rather than a port probe: it only passes once the world exists.
HEALTHCHECK --interval=15s --timeout=4s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.SIM_PORT||8787)+'/api/status').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

# Exec form, so node is PID 1 and receives SIGTERM directly. That matters: the
# server's SIGTERM handler writes a final snapshot, and routing through a shell
# would swallow the signal and lose up to a minute of the run on every restart.
CMD ["node", "dist-server/main.mjs"]


# ---------------------------------------------------------------------------
# web — the viewer
# ---------------------------------------------------------------------------
FROM nginx:1.27-alpine AS web
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=15s --timeout=4s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/ >/dev/null 2>&1 || exit 1
