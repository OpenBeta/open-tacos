# Testing guide

This document explains how tests are organised, how to run them, and what to keep in mind when adding or editing tests in `open-tacos`. It is intended for both human contributors and coding agents.

## Quick start

Requirements:

- Node.js 24 (CI and production use Node 24)
- Yarn 1.x (`yarn`)

```bash
# install dependencies
yarn install

# run the full Jest suite
yarn test

# run one test file
yarn test src/components/users/__tests__/PublicProfile.tsx

# run tests matching a name
yarn test src/components/logbook/__tests__/DifficultyPyramid.test.tsx -t "separates mixed"

# watch mode while developing
yarn test --watch

# lint (same command CI runs)
yarn lint

# coverage for the current suite
yarn test --coverage
```

Tests run with Jest and `next/jest` in a jsdom environment. `src/js/setupTests.ts` loads `@testing-library/jest-dom` and a `ResizeObserver` polyfill for components that use charts/responsive layouts.

## Test layout and naming

Tests live next to the code they cover, usually in a `__tests__` directory:

| Area | Typical location |
| --- | --- |
| API route handlers | `src/app/api/**/__tests__/*.test.ts` |
| Shared utilities, grades, GraphQL helpers, stores, hooks | `src/js/**/__tests__/*.test.ts(x)` |
| Components | `src/components/<area>/__tests__/*.test.tsx` |
| App Router components/pages | colocated `__tests__` directories |

Guidelines:

- New test files should use the `*.test.ts` or `*.test.tsx` suffix.
- Put reusable fixtures, factories and helper components in separate files (or outside `__tests__`) so they are not mistaken for test suites.
- Keep test data small and local to the test unless it is shared by multiple suites.
- API route tests should start with `/** @jest-environment node */` when they use `NextRequest`/Web APIs instead of the DOM.

## How the tests are written

### API route tests

Route handlers are tested by importing the exported HTTP method (`GET`, `POST`, etc.) and calling it directly with a `NextRequest`. Keep the test focused on status codes, response JSON and the inputs passed to downstream calls.

Useful patterns:

- Mock the auth wrapper/module (for example `withUserAuth`) rather than trying to mint real Auth0 tokens.
- Mock network clients (`axios`, `graphqlClient`, `@google-cloud/storage`) and assert the request payloads they receive.
- Use `beforeEach(() => jest.clearAllMocks())` and reset mock return values between tests.
- Test validation errors, auth failures and edge cases as well as the happy path. See `src/app/api/user/bulkImportTicks/__tests__/route.test.ts` for an example.

### Component tests

Use `@testing-library/react` and `@testing-library/user-event`:

```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

render(<MyComponent />)
expect(screen.getByRole('button', { name: /save/i })).toBeInTheDocument()
await userEvent.setup().click(screen.getByRole('button', { name: /save/i }))
```

Preferences:

- Query by role, label or visible text where possible; use `data-testid` only when there is no better accessible query.
- Assert user-visible behaviour and state changes, not implementation details.
- Use `findBy*` / `waitFor` for async updates instead of arbitrary sleeps.
- Avoid snapshots for new tests; existing snapshots are not a reason to add more.
- Mock heavy or browser-only dependencies (charts, maps, editors) minimally — keep enough real behaviour to catch regressions.

Common modules to mock when needed:

- `next-auth/react` (`useSession`, `signIn`, `signOut`)
- `next/navigation` (`useRouter`, `usePathname`, `useSearchParams`)
- Apollo/GraphQL clients (or use `MockedProvider`)
- Auth0 management client (`src/js/auth/ManagementClient.ts`)
- External services such as GCS, Typesense, Mapbox and recharts

### Hooks and stores

Test hooks with `@testing-library/react`'s `renderHook`/`act`, or through a small test component. Mock external clients and use fake timers only when the code under test depends on real time/debounce behaviour. Reset Zustand stores between tests to avoid order dependence.

### App Router/server components

Async React Server Components and full page data flows are not a good fit for jsdom unit tests. Test the pure logic/data-fetching helpers they call, or cover the end-to-end page flow with an E2E test when one is available. Do not write tests that require a live staging/production API, Auth0 tenant or Mapbox token.

## Determinism and isolation

- Tests must pass without internet access or secrets. Never call production/staging services (OpenBeta APIs, Auth0, GCS, Typesense, Mapbox, third-party sites).
- Do not depend on the current date/time or local timezone unless the test explicitly controls it (`jest.useFakeTimers()`, fixed `Date`, mocked timezone). Date-sensitive bugs have bitten this repo before.
- Clean up timers, mocks and global state between tests.
- Tests should be independent and pass in any order.
- `@next/env` loads local environment files for Jest, but tests should not assume a contributor has any personal secret. Set dummy values locally in the test when a module reads a required env variable at import time.

## Issues and regression test policy

Before adding tests around a feature or bug, check the relevant GitHub issues in `OpenBeta/open-tacos` (and linked `openbeta-graphql` issues where applicable).

- For a bug fix, add a regression test that fails before the fix and passes after it. Reference the issue number in the PR description (and in the test name if useful).
- For **test-only PRs**, do not add failing tests or new `.skip`/`.todo` tests for an unfixed bug. If a test uncovers a bug, note it in the PR description and in the issue, and split the fix + regression test into a separate PR.
- Do not encode buggy current behaviour as the desired outcome just to get a green test. Test the correct contract where it already holds, and leave the known-broken path for the fix.
- When touching an existing area, check whether an open issue exists for that area so tests cover the reported scenario once fixed.

## Coverage expectations

- Run `yarn test --coverage` before sending a PR touching logic with tests.
- Coverage is a guide, not the goal: behaviour assertions, error paths and issue regressions are more valuable than hitting a percentage with render-only tests.
- Do not lower coverage in files you touch. Add tests for new branches/functions and prefer extracting testable pure logic when a component becomes too complex.
- High-value areas to add coverage in are auth/API routes, hooks/stores, grades/date handling, logbook/chart logic, editor/import logic, and form validation.
- Avoid chasing 100% on presentational layout or server-rendered pages that are better covered by E2E/manual checks.

## CI and pull requests

- `.github/workflows/nodejs.yml` runs `yarn lint` and, on pull requests, `yarn test --ci --coverage` with Node 24.
- Fork PRs may wait for a maintainer to approve/run workflow checks; this is normal for outside contributors.
- Keep test-only PRs grouped by domain/section instead of one PR per file. A single PR may cover several related files and include fixtures/helpers.
- Do not mix unrelated production refactors into test-only PRs.
- PR descriptions should mention:
  - the areas covered and commands run
  - whether any issues were checked/referenced
  - any bugs discovered that need a separate fix PR
- Respect existing lint/style rules (`yarn lint`) and avoid drive-by formatting changes.

## Current known gaps

The test suite is healthy but coverage is still limited. Good places to contribute tests (and where to check for regressions) include:

- API route handlers under `src/app/api/**`
- auth/management helpers under `src/js/auth/**`
- hooks/stores under `src/js/hooks/**` and `src/js/stores/**`
- logbook charts and grade formatting (`src/components/logbook/**`, `src/js/grades/**`)
- crag sorting/views, search components and keyboard interactions
- editor/CSV parsing and form validation
- media upload/gallery hooks and components
- Basecamp dashboards and map components

See open GitHub issues for reported bugs in these areas before writing related tests.
