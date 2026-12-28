# Agent guide — open-tacos

This repository is the Next.js web frontend for OpenBeta. Read [`TESTING.md`](./TESTING.md) before adding or editing tests, and [`I18N.md`](./I18N.md) before adding or changing user-visible strings.

## Project basics

- Stack: Next.js App Router, React, TypeScript, Jest + `next/jest`, Testing Library, Tailwind.
- Package manager: Yarn 1.x. Use Node 24 (CI and production use Node 24; `package.json` requires Node 24).
- Base branch for PRs: `develop`.
- Lint command: `yarn lint` (`ts-standard`). Avoid unrelated formatting/style edits.
- Localization: follow [`I18N.md`](./I18N.md) (next-intl; do not add new custom i18n code).

## Commands

```bash
yarn install
yarn test
yarn test <path-to-test-file>
yarn test <path> -t "<test name>"
yarn test --coverage
yarn lint
```

## Rules for test work

- Keep test-only PRs scoped and grouped by section/domain; do not open one PR per file and do not include production behaviour changes.
- Tests must be deterministic and offline: mock Auth0, GraphQL/Apollo, GCS, Mapbox, Typesense, recharts and other external/heavy dependencies as needed. Never require real secrets or call staging/production.
- Check relevant GitHub issues first. If a test exposes an unfixed bug, document it in the PR/issue and leave the fix plus regression test for a separate PR. Do not add failing tests or new `.skip`/`.todo` tests to a test-only PR.
- Prefer user-visible behaviour, accessible queries (`getByRole`, `getByLabelText`), and error/edge-case assertions over snapshots or render-only tests.
- New test files should use `*.test.ts`/`*.test.tsx`; keep reusable fixtures/helpers separate from test suites.
- Run the focused tests and `yarn test` before finishing; keep existing coverage from decreasing.
- Fork PRs may need maintainer approval for GitHub Actions CI.

See `TESTING.md` for test categories, mocking patterns, coverage guidance, CI behavior and known coverage gaps.
