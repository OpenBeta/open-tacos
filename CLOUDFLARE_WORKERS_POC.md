# Cloudflare Workers POC — Next.js frontend migration

Status: **Compatibility spike branch pushed for collaboration** (no PR yet; not approved for staging or production, no DNS changes, no Railway changes). Updated and revalidated on Next.js 16 (2026-12-31).

Goal: evaluate running the `open-tacos` Next.js frontend on Cloudflare Workers with **vinext**, including a read-only POC, a staging path, and Vercel-like pull-request previews. This document records what was tested, what is blocked, what can be worked around now, and the decisions needed before progressing.

## Table of contents

- [Current app constraints](#current-app-constraints)
- [What was tested locally](#what-was-tested-locally)
- [Blockers, upstream status, and workarounds](#blockers-upstream-status-and-workarounds)
- [Mobile app impact](#mobile-app-impact)
- [Proposed POC phases and decision gates](#proposed-poc-phases-and-decision-gates)
- [Staging and PR previews](#staging-and-pr-previews)
- [Open questions and decisions needed](#open-questions-and-decisions-needed)
- [References](#references)

## Current app constraints

- Next.js 16 App Router with React 19.3, TypeScript, Jest + Testing Library, Tailwind.
- 27 pages, 18 route handlers, and 7 layouts.
- ISR/revalidation is used:
  - area and climb pages: `revalidate = 2592000` (30 days)
  - gallery pages: `revalidate = 3600` (1 hour)
  - home page: `revalidate = 3600`
  - `/u/[username]/ticks`: `revalidate = 10`
  - `revalidatePath` / `revalidateTag` through `/api/invalidate*` and `/api/revalidate`
- Kubernetes deployments use a Redis cache handler (`cache-handler.mjs`). Cloudflare Workers cannot use that path as-is.
- Images use a custom Next image loader (`src/image-loader.js`) that builds CDN URLs with `?w=<width>&q=<quality>` from `NEXT_PUBLIC_CDN_URL`.
- Auth is built on **NextAuth v4 + Auth0**:
  - custom Auth0 claims (`https://tacos.openbeta.io/user_metadata`, roles)
  - Auth0 access and refresh tokens, custom token refresh logic
  - Auth0 Management SDK routes (Basecamp/admin, email verification, bulk import)
  - `withUserAuth` protects API routes through either a cookie session or a Bearer Auth0 token
- The mobile app uses a separate Auth0 flow and `/api/mobile/*` endpoints; details are in [Mobile app impact](#mobile-app-impact).
- 14 SVG imports expect React components via `@svgr/webpack` in `next.config.js`.
- Client-side heavy libraries include MapLibre/Mapbox, Paper.js canvas tools, and TypeScript/GraphQL clients.
- The current deployment uses Railway/Nixpacks (`railway.toml`) and Docker; `develop` is mirrored to `staging`.

## What was tested locally

Branch: `spike/cloudflare-vinext` (pushed for collaboration, no PR; nothing deployed).

### Compatibility check

`npx vinext check` reported **89% compatible** after the Next.js 16 update:

- 27 supported
- 3 partial: `images`, `turbopack`, `webpack`
- 2 issues: `cacheHandler`, `next-auth`
- Imports: 9/9 fully supported (`next/image`, `next/navigation`, `next/link`, `next/dynamic`, `next/server`, `next/cache`, etc.)
- Config: 7/11 (redirects, rewrites, output, `serverExternalPackages`, `cacheMaxMemorySize`, `typescript.tsconfigPath`, `experimental.optimizePackageImports` supported; `cacheHandler` ignored)
- Libraries: 4/5 (`tailwindcss`, Radix, zod, react-hook-form compatible; `next-auth` flagged)

### Initialization

Initialized non-destructively with:

```bash
npx vinext init --platform=cloudflare --name open-tacos-poc \
  --cdn-cache=response-store --response-store-mode=self-contained \
  --data-cache=none --image-optimization=none \
  --no-prerender --no-warm-cache
```

Generated/modified locally:

- Added `vinext`, `@vinext/cloudflare`, `react-server-dom-webpack`, `vite`, `@vitejs/plugin-react`, `@vitejs/plugin-rsc`, `@cloudflare/vite-plugin`, `cf`
- Added `vite.config.ts` (vinext + Response Store + Cloudflare Vite plugin)
- Added `cloudflare.config.ts` (Worker `open-tacos-poc`, Response Store self-contained bindings)
- Added `dev:vinext`, `build:vinext`, `start:vinext`, `deploy:vinext` scripts
- Added `"type": "module"` to `package.json`
- Renamed `jest.config.js`, `postcss.config.js`, and `tailwind.config.js` to `.cjs`
- Added `.cloudflare/`, `.vinext/`, and `dist/` to `.gitignore`
- After rebasing onto Next.js 16: converted `next.config.js` to ESM for `"type": "module"`, suppressed `output: "standalone"` when `VINEXT=true` so the Cloudflare Vite plugin can emit its own output, and included the two config files in `tsconfig.json` for lint/typecheck

Existing Next.js scripts/config are preserved for comparison. The `next.config.js` webpack function is still ignored by vinext (and Next 16 defaults to Turbopack).

### Production build

Both `yarn build:vinext` and `yarn build` (Next.js 16) succeed without application code changes:

- 27 pages classified
- 18 route handlers included
- ISR routes recognized (`/area`, `/climb`, `/gallery`, `/u/[username]/ticks`)

### Local Worker preview

Revalidated on Next.js 16 with `yarn start:vinext --port 4181` (same baseline behavior):

- `/maps` returned **200**.
- `/`, `/about`, `/area/...`, `/login`, `/u/.../ticks` returned **500** with:
  - `Element type is invalid: expected a string ... but got: object`
  - Cause: `@svgr/webpack` is ignored, so SVG default imports become static image objects instead of React components.
- `/api/auth/session`, `/api/auth/providers`, `/api/auth/csrf` returned **500** with:
  - `TypeError: (0, lO.default) is not a function`
  - Cause: NextAuth v4 is not compatible with vinext/Workers.
- Worker env vars must be declared in `cloudflare.config.ts`; `.env` values are not automatically visible to server code in the Worker:
  - Initially failed with `AUTH0_DOMAIN not defined`
  - `OPENBETA_API_SERVER` and Auth0 vars had to be declared as `bindings.text()` / `bindings.secret()` locally.
  - `NEXT_PUBLIC_*` values must be present at build time; a missing build-time `NEXT_PUBLIC_API_SERVER` resulted in `Invalid URL: /graphql`.
  - The temporary local config bindings contain no secret values and are not committed.
- SSE/client-heavy routes, GCS storage routes, Auth0 Management routes, and mobile routes have not yet been verified in the Worker.

## Blockers, upstream status, and workarounds

### 1. NextAuth v4 — biggest blocker for full migration

Impact: **high**. Blocks all authenticated web flows (`/api/auth/*`, session cookie, login/logout, edit forms, user APIs, Basecamp).

Upstream status (as of Dec 2026):

- Vinext issue [#727](https://github.com/cloudflare/vinext/issues/727) (closed): NextAuth v4 does not work with vinext/Workers; maintainers recommend **Better Auth**. NextAuth/Auth.js merged into Better Auth.
- No upstream plan to add NextAuth v4 compatibility.
- `vinext check` explicitly flags `next-auth`.
- Local preview reproduced the runtime failure on `/api/auth/*`.

Current app footprint:

- ~63 non-test files reference `next-auth` / `next-auth/react`.
- 15 edit forms call `useSession({ required: true })` individually.
- ~39 test files mock `next-auth/react` individually.
- Server helpers: `withUserAuth`, `getFreshAccessToken`, Auth0 management routes, mobile routes, `next-auth.d.ts`.

Workarounds / paths:

- **Do not wait for upstream NextAuth v4 support.**
- For a read-only POC, omit/gate auth and prove public routes only.
- For a full web migration, migrate web auth to **Better Auth** with Auth0 as an OIDC/OAuth provider:
  - Better Auth Generic OAuth plugin explicitly supports Auth0 (`discoveryUrl`, PKCE, custom user info/profile mapping, token refresh params/audience, RP-initiated logout).
  - Needs a persistent user/session store on Workers (likely D1) and mapping of Auth0 `user_metadata.uuid`, nick, roles, access/refresh tokens to the existing app/backend user model.
  - Existing web NextAuth sessions can be invalidated; accepting a one-time web re-login is fine (Auth0 accounts remain).
  - Centralizing auth (one client hook/provider, server `getSession` helper, layout-level guards instead of 15 repeated `useSession` calls) would likely leave the code cleaner than the current scattered pattern.
  - Rough effort: **1–2 day auth spike**; **~1–2 weeks** for a safe full web migration including tests, roles/Basecamp, token refresh, and staging verification. Not a safe one-week refactor without dedicated scope.
  - Prefer doing the auth migration on the existing Next/Railway app first to decouple it from the Workers migration.
- Evaluate **OpenNext Cloudflare adapter** in parallel as a fallback: it runs the actual Next.js build on Workers and may support NextAuth v4 better with modern compatibility dates. If neither vinext + Better Auth nor OpenNext is viable within the decision timebox, do **not** cut over production.

### 2. SVG imports / ignored webpack SVGR — runtime blocker, small fix

Impact: **medium** (crashes pages using icons, but limited scope).

Upstream status:

- Issue [#3313](https://github.com/cloudflare/vinext/issues/3313) (closed): custom webpack/turbopack loaders are ignored; migrate to Vite.
- PR [#2348](https://github.com/cloudflare/vinext/pull/2348) (open since June) aims to apply configured webpack loaders, but is not merged.

Workaround now:

- Import SVG components with an explicit query such as `svg?react` and add a Vite SVG/React plugin configured for that query (avoids vinext's default static-image rewrite, which only matches imports ending literally in `.svg`), **or**
- Convert the ~14 SVG imports (~9 unique assets) to TSX React components.

This should be done before the read-only POC.

### 3. Custom `next/image` loader ignored — medium

Impact: **medium** (no hard crash expected, but CDN resizing/quality behavior and responsive images may change).

Upstream status:

- Issue [#2699](https://github.com/cloudflare/vinext/issues/2699) (closed as documented behavior): `images.loader`/`loaderFile` are ignored; per-component `loader` is limited (single width/no `srcSet`).
- Open PRs: [#3686](https://github.com/cloudflare/vinext/pull/3686) (active, last updated Dec 16) and [#4905](https://github.com/cloudflare/vinext/pull/4905) (conflicting). Timing is not guaranteed.

Workaround now:

- Create a local image wrapper around native `<img>` (or a custom component) that reproduces `src/image-loader.js` and generates `srcSet`/`sizes`, or temporarily accept unoptimized images for the read-only POC.
- The app has 17 non-test files importing `next/image`, mainly gallery/media/profile components.

### 4. Redis `cacheHandler` ignored — expected; use Workers Response Store

Impact: **low for POC**, expected migration change.

- The existing `cache-handler.mjs` (Redis) is not used on Workers.
- The spike configured **Workers Response Store** (`response-store`, self-contained), which supports ISR and `revalidateTag`/`revalidatePath`.
- Known open issues to watch:
  - [#5560](https://github.com/cloudflare/vinext/issues/5560): page rendered before tag invalidation can be stored after it and served fresh; PR [#5564](https://github.com/cloudflare/vinext/pull/5564) is ready for review.
  - [#5573](https://github.com/cloudflare/vinext/issues/5573): local dev purge alarm without `ctx.cache`; PR [#5574](https://github.com/cloudflare/vinext/pull/5574) is ready for review.
- Test `/api/invalidate*` and `/api/revalidate` behavior before staging. Watch Workers Cache purge rate limits (shared per account).

### 5. Worker environment and secrets

Impact: **low/medium** (configuration work, not a runtime incompatibility).

- Declare server env vars in `cloudflare.config.ts` using `bindings.text()` and `bindings.secret()`.
- `NEXT_PUBLIC_*` variables must exist at build time (per environment/mode).
- Do not commit secrets; use Cloudflare secrets/`.dev.vars` locally and CI secrets.
- Required env groups: staging API/GraphQL, CDN, Typesense, Mapbox, Discord, Auth0, NextAuth/Better Auth secret, GCS if media upload/delete is in scope, `MOBILE_AUTH_SECRET` for mobile routes.

### 6. Not yet verified on Workers

- `@google-cloud/storage` signed URL and remove-media routes.
- `auth0` Management SDK / Basecamp routes.
- Mobile `/api/mobile/*` routes and `withUserAuth` Bearer fallback.
- Map/gallery/topo client bundles and runtime behavior.
- Full worker bundle size, CPU time, and memory under real traffic.

## Mobile app impact

The mobile app does **not** use NextAuth web cookies or `/api/auth/*`:

- `POST /api/mobile/login` uses `auth0Client.oauth.passwordGrant(...)` (Auth0 ROPG) and returns Auth0 access/refresh tokens.
- `POST /api/mobile/refreshToken` uses Auth0 refresh-token grant.
- `POST /api/mobile/logout` verifies the Bearer access token via Auth0 JWKS and revokes the refresh token.
- Mobile API calls send `Authorization: Bearer <Auth0 token>`. `withUserAuth` currently checks cookie session first, then verifies the Bearer token with Auth0 JWKS and sets `x-openbeta-user-uuid`, `x-auth0-userid`, and `x-auth0-access-token`.

If Better Auth is scoped to the **web session layer only**, mobile impact should be near zero and no mobile app release should be needed:

Keep unchanged:

- Auth0 tenant/domain, audience (`https://api.openbeta.io`), scopes, custom claims/actions, and roles.
- Auth0 client credentials for mobile ROPG and password/refresh grant types.
- `/api/mobile/*` routes, `withMobileAuth`, and `MOBILE_AUTH_SECRET`.
- Auth0 access/refresh tokens already stored on mobile devices.
- `user_metadata.uuid` mapping so web and mobile resolve the same backend user.

Must verify/handle:

- Replace only the cookie-session portion of `withUserAuth`; preserve the Bearer fallback and never return early for a missing/empty web session before checking Bearer auth.
- Keep `initializeUserInDb`/Auth0 `user_metadata` behavior for web sign-ins (Better Auth's internal user ID must not replace the backend `uuid`).
- Do not disable password/refresh grants or alter scopes/claims on the shared Auth0 application. If using a separate Auth0 app for web, keep mobile on the existing app.
- Only web users are forced to sign in again after cutover; mobile sessions stay valid.
- Test mobile routes and one Bearer-protected web API route on the Worker (Node compat for `auth0` SDK and `jose`).

## Proposed POC phases and decision gates

### Phase 0 — local compatibility spike (done)

- `vinext check`, non-destructive `vinext init`, `build:vinext`, local Worker preview.
- Result: build succeeds; public pages blocked by SVG transform; auth blocked by NextAuth v4; `/maps` works.

### Phase 1 — public read-only Worker POC

- Apply SVG workaround and Worker env bindings; add local image wrapper if needed.
- Deploy to a dedicated Worker (`open-tacos-poc`) on `*.workers.dev` using staging API/CDN; no auth routes or production data mutations.
- Verify `/`, `/about`, area/climb pages, maps, search, gallery/public ticks, ISR, and image rendering.
- Measure response time, worker bundle size/CPU, logs/observability.
- Exit criteria: public site works on staging data; performance/operational data captured.

#### Phase 1 results (deployed read-only POC)

Deployed on the personal Cloudflare account (`Steve.bartlett@mac.com's Account`):
**https://open-tacos-poc.sb-consult.workers.dev** (Worker `open-tacos-poc`, `X-Robots-Tag: noindex, nofollow`; no custom domain yet).

What was needed on `spike/cloudflare-vinext`:

- **`vite.config.ts`** — KV data cache via `kvDataAdapter()` (`VINEXT_KV_CACHE`, namespace `open-tacos-poc-cache`; no R2 / Response Store bindings). Custom `svgrPlugin` rewrites `.svg` imports to `?svgr` before `vinext:image-imports` sees them, then compiles with `@svgr/core`. Vite aliases `next/image` → `src/lib/vinext-image.tsx` (recreates `src/image-loader.js` CDN URLs + `srcSet`) and `path` → `src/lib/path-shim.ts` (client components use `basename`).
- **`next.config.js`** — when `VINEXT=true`, `@turf/*` resolveAlias points at each package's ESM entry (`dist/es/index.js`); the CJS alias made `lineToPolygon` undefined on the client (map crash on area/climb pages).
- **`cloudflare.config.ts`** — entrypoint `src/poc-worker.ts`; env `OPENBETA_API_SERVER=https://stg-api.openbeta.io` and `OPEN_COLLECTIVE_API_URI=https://api.opencollective.com/graphql/v2`.
- **`src/poc-worker.ts`** — delegates to `vinext/server/fetch-handler`; stubs `/api/auth/session`, `/api/auth/csrf`, `/api/auth/providers` (empty unauthenticated JSON) and `/api/auth/_log` (204) so NextAuth v4 doesn't throw 500s; sets `X-Robots-Tag: noindex, nofollow` on all responses.

Verified: `/`, `/about`, `/maps`, `/pulse`, `/area/:uuid`, `/climb/:uuid/:slug`, `/u/:username` return 200 with SVG icons, CDN photos, gallery grids, and area/climb maps rendering without app console errors in headless Chrome. Warm TTFB from the dev laptop is roughly **0.1–0.4 s** (`/` ~0.10 s, `/about` ~0.09 s, `/climb` ~0.12 s, `/area` ~0.39 s, `/pulse` ~0.12 s, `/maps` ~0.74 s dynamic) vs ~0.2–0.4 s on production `openbeta.io` from the same machine. First request after deploy is cold (~3.3 s for `/`) while the Worker fetches staging GraphQL and fills KV.

Known POC limits: auth/login/logout/edit/upload/mutations are **not** functional (auth endpoints stubbed unauthenticated; NextAuth v4 incompatible with vinext/Workers); staging API/CDN data; maps verified by bundle/console but headless Chrome has no WebGL; no custom domain or CI previews yet.

### Phase 2 — auth evaluation & go/no-go

- Timebox a test of **OpenNext + NextAuth v4** and a **Better Auth + Auth0** spike.
- Include mobile smoke checks (login, refresh, Bearer-protected route).
- Decision gate with maintainers:
  - Go if public POC meets goals and an auth path is credible and resourced.
  - No-go for full migration if neither auth path works within the timebox and no auth migration project is approved; keep the POC read-only.

### Phase 3 — staging Worker

- Deploy a staging Worker from the `staging` branch/mode with staging API, Auth0 callback URL, and staging secrets.
- Test login/logout/session, edit forms/mutations, GCS/media routes if in scope, Basecamp/admin, mobile routes.
- Do not repoint `staging.openbeta.io` DNS yet; use a separate hostname or `workers.dev` URL.

### Phase 4 — pull-request previews (Vercel-like)

Target workflow:

- One Cloudflare **Worker Preview** per PR under the POC/staging Worker.
- GitHub Actions on `pull_request` (`opened`, `synchronize`, `reopened`, `closed`):
  - Build and deploy with `npx @vinext/cloudflare previews deploy --preview-name pr-<number> --mode staging`
  - Parse Preview URL and comment/edit a single PR comment
  - Probe a health route
  - Delete Preview on PR close (`npx @vinext/cloudflare previews delete --name pr-N --skip-confirmation`)
  - Run only for same-repository PRs (fork PRs do not get secrets), or use a safe preview-only path.
- Use preview-safe staging resources/secrets and avoid shared production caches; Cloudflare Access should protect previews if they expose anything non-public. `workers.dev` preview URLs include `X-Robots-Tag: noindex`.
- Alternative: Workers Builds connected to GitHub Create Preview builds with custom preview command `vinext-cloudflare previews deploy`; this requires Cloudflare Git integration and duplicates existing GitHub CI, so GitHub Actions is the initial recommendation.

### Phase 5 — production cutover (not in POC)

- Requires parity, observability, rollback plan, Auth0 production callbacks, and DNS cutover plan.

## Open questions and decisions needed

1. Cloudflare account/zone ownership; POC Worker name and whether to reserve a custom POC hostname.
2. Who creates `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` GitHub Actions secrets and Cloudflare Access policy for previews.
3. Confirm cache choice: Response Store self-contained (recommended) vs service-binding mode.
4. Confirm image strategy: keep custom CDN loader with local wrapper (`image-optimization=none`) vs Cloudflare Images.
5. Auth direction: OpenNext fallback vs Better Auth/Auth0 migration; ownership and timeline for auth work; whether one-time web re-login is acceptable.
6. Auth0 app strategy: same Auth0 app with new Worker callback URLs vs separate web Auth0 app; session store choice (e.g. D1).
7. POC scope: read-only public pages first vs attempting full auth/upload parity in the first iteration.
8. Preview visibility: Cloudflare Access required? Do previews need authenticated flows or read-only first?

## References

- Vinext compatibility dashboard: https://vinext.dev/compatibility
- Cloudflare Next.js/vinext guide: https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/
- Cloudflare Vercel → Workers Next.js guide: https://developers.cloudflare.com/workers/static-assets/migration-guides/vercel-to-workers/nextjs/
- Cloudflare Workers Previews: https://developers.cloudflare.com/workers/previews/
- Cloudflare Workers Builds: https://developers.cloudflare.com/workers/ci-cd/builds/
- Better Auth Generic OAuth (Auth0/OIDC): https://www.better-auth.com/docs/plugins/generic-oauth
- Vinext issues/PRs:
  - NextAuth: https://github.com/cloudflare/vinext/issues/727
  - Image loader: https://github.com/cloudflare/vinext/issues/2699, https://github.com/cloudflare/vinext/pull/3686, https://github.com/cloudflare/vinext/pull/4905
  - SVG/webpack loaders: https://github.com/cloudflare/vinext/issues/3313, https://github.com/cloudflare/vinext/pull/2348
  - Response Store: https://github.com/cloudflare/vinext/issues/5560, https://github.com/cloudflare/vinext/pull/5564, https://github.com/cloudflare/vinext/issues/5573, https://github.com/cloudflare/vinext/pull/5574
- Local spike branch: `spike/cloudflare-vinext` (pushed POC branch, no PR).
- POC deployment: https://open-tacos-poc.sb-consult.workers.dev
