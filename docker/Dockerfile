FROM node:24-alpine AS base

# Install dependencies only when needed
FROM base AS deps
# Check https://github.com/nodejs/docker-node/tree/b4117f9333da4138b03a546ec926ef50a31506c3#nodealpine to understand why libc6-compat might be needed.
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Install dependencies based on the preferred package manager
COPY package.json yarn.lock* package-lock.json* pnpm-lock.yaml* .npmrc* ./
RUN \
  if [ -f yarn.lock ]; then yarn --frozen-lockfile; \
  elif [ -f package-lock.json ]; then npm ci; \
  elif [ -f pnpm-lock.yaml ]; then corepack enable pnpm && pnpm i --frozen-lockfile; \
  else echo "Lockfile not found." && exit 1; \
  fi


# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Next.js collects completely anonymous telemetry data about general usage.
# Learn more here: https://nextjs.org/telemetry
# Uncomment the following line in case you want to disable telemetry during the build.
ENV NEXT_TELEMETRY_DISABLED=1

# NEXT_PUBLIC_* vars are inlined into the client bundle at build time, so they must be
# real here, not just at runtime. Railway only forwards a variable into this stage if it's
# declared as an ARG with a matching name (build is isolated from the host env by default).
# Everything else (Auth0 secrets, NEXTAUTH_SECRET, OPENBETA_API_SERVER, etc.) is server-only:
# Next still needs *some* value present to get through route collection during the build,
# but the real values only matter at runtime, where Railway injects them automatically with
# no ARG needed. Passing real secrets as ARG is avoided on purpose (Railway: build args can
# end up visible in image history).
#
# Any of these ARGs Railway doesn't have configured resolve to an empty string. We only
# write a var into .env.production.local (Next's highest-precedence env file) when it's
# actually non-empty, so an unconfigured one falls through to the committed .env's fallback
# value instead. Setting `ENV X=$X` unconditionally here would set process.env.X to '' even
# when unset — and dotenv never overrides a key that's already present, even if it's empty —
# which would silently blank out the .env fallback. (This bit OPENBETA_API_SERVER, which
# isn't even one of these ARGs: .env defines it as `$NEXT_PUBLIC_API_SERVER`, a shell-style
# reference resolved by Next's own env loader, so blanking that var out cascaded into this
# one too.)
ARG NEXT_PUBLIC_API_SERVER
ARG NEXT_PUBLIC_BASE_URL
ARG NEXT_PUBLIC_CDN_URL
ARG NEXT_PUBLIC_DISCORD_INVITE
ARG NEXT_PUBLIC_TEST_AREA_IDS
ARG NEXT_PUBLIC_TYPESENSE_API_KEY
ARG NEXT_PUBLIC_TYPESENSE_NODES
RUN { [ -n "$NEXT_PUBLIC_API_SERVER" ] && echo "NEXT_PUBLIC_API_SERVER=$NEXT_PUBLIC_API_SERVER" >> .env.production.local; } ; \
    { [ -n "$NEXT_PUBLIC_BASE_URL" ] && echo "NEXT_PUBLIC_BASE_URL=$NEXT_PUBLIC_BASE_URL" >> .env.production.local; } ; \
    { [ -n "$NEXT_PUBLIC_CDN_URL" ] && echo "NEXT_PUBLIC_CDN_URL=$NEXT_PUBLIC_CDN_URL" >> .env.production.local; } ; \
    { [ -n "$NEXT_PUBLIC_DISCORD_INVITE" ] && echo "NEXT_PUBLIC_DISCORD_INVITE=$NEXT_PUBLIC_DISCORD_INVITE" >> .env.production.local; } ; \
    { [ -n "$NEXT_PUBLIC_TEST_AREA_IDS" ] && echo "NEXT_PUBLIC_TEST_AREA_IDS=$NEXT_PUBLIC_TEST_AREA_IDS" >> .env.production.local; } ; \
    { [ -n "$NEXT_PUBLIC_TYPESENSE_API_KEY" ] && echo "NEXT_PUBLIC_TYPESENSE_API_KEY=$NEXT_PUBLIC_TYPESENSE_API_KEY" >> .env.production.local; } ; \
    { [ -n "$NEXT_PUBLIC_TYPESENSE_NODES" ] && echo "NEXT_PUBLIC_TYPESENSE_NODES=$NEXT_PUBLIC_TYPESENSE_NODES" >> .env.production.local; } ; \
    true

RUN \
  if [ -f yarn.lock ]; then yarn run build; \
  elif [ -f package-lock.json ]; then npm run build; \
  elif [ -f pnpm-lock.yaml ]; then corepack enable pnpm && pnpm run build; \
  else echo "Lockfile not found." && exit 1; \
  fi

# Production image, copy all the files and run next
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
# Uncomment the following line in case you want to disable telemetry during runtime.
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public

# Automatically leverage output traces to reduce image size
# https://nextjs.org/docs/advanced-features/output-file-tracing
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT=3000

# server.js is created by next build from the standalone output
# https://nextjs.org/docs/pages/api-reference/config/next-config-js/output
ENV HOSTNAME="0.0.0.0"
CMD ["node", "server.js"]