# SorobanLard — Frontend Repo

> **Next.js 14 frontend for Africa's practical skills online learning platform**

This is **Repo 3 of 3** in the SorobanLard project:

| Repo | Description |
|------|-------------|
| `sorobanlard-contract` | Soroban smart contract — course payments + certificates |
| `sorobanlard-backend` | NestJS API — content, progress, users |
| `sorobanlard-frontend` ← you are here | Next.js 14 — student and instructor portal |

---

## Pages

| Route | Auth | Description |
|---|---|---|
| `/` | — | Public course marketplace with search and category filters |
| `/auth/login` | — | Freighter wallet connect with student/instructor role selection |
| `/signup` | — | Email signup; sends a verification link (no session until verified) |
| `/verify-email?token=…` | — | Consumes the emailed token to activate the account |
| `/dashboard/courses` | ✓ | Student: enrolled courses. Instructor: redirects to instructor dashboard |
| `/dashboard/courses/:id` | — | Course detail page — overview, curriculum, enroll button |
| `/dashboard/courses/:id/learn` | ✓ | Video player with lesson sidebar, progress tracking, completion |
| `/dashboard/courses/create` | ✓ INSTRUCTOR | Create course form with on-chain registration |
| `/dashboard/instructor` | ✓ INSTRUCTOR | Revenue stats + my courses list |
| `/dashboard/certificates` | ✓ | Student's earned certificates with copy + share links |
| `/certificates/:id` | — | **Public** certificate verification page (no login needed) |
| `/notifications` | ✓ | Notification feed with colour-coded types |

---

## Design System

SorobanLard's foundational token system is documented in:

- `src/styles/tokens.css` (source of truth for CSS variables)
- [`design-system-tokens.md`](design-system-tokens.md) (token layers, adding new tokens, WCAG checks)
- `typography-system.md` (modular type scale and semantic text roles)

**Typography:**
- Display headings: Playfair Display (serif)
- Body: DM Sans
- Code/IDs: JetBrains Mono

---

## Key Features

**Public course marketplace** (`/`) — browse, search, and filter active courses by category and level without signing in. The homepage shows a category pill bar with all eight SorobanLard skill areas. The full catalogue at `/courses` keeps search, filters, sort, and page in the URL; see [docs/course-discovery.md](docs/course-discovery.md) for filter boundaries, global filtering/pagination, and `CourseCard` behaviour.

**Role-aware login** (`/auth/login`) — the login page has a student/instructor toggle. First-time users pick their role here and it is set on their account.

**Course learn page** (`/dashboard/courses/:id/learn`) — full-screen layout with a lesson sidebar (modules expanded/collapsed, completed lessons marked with checkmarks) and a main content area with the video player. Students click "Mark complete" after each lesson. Progress percentage updates live. The sidebar's Lessons, Resources, Notes, and Q&A tabs follow the WAI-ARIA tabs pattern, and `?lesson=` deep links select and expand the lesson; see [docs/course-learn.md](docs/course-learn.md).

**Certificate verification page** (`/certificates/:id`) — a public, shareable page showing a gold certificate with the student's name, course title, instructor, issue date, and blockchain verification status. Uses server-side rendering for fast sharing.

**Instructor course creation** — three-step flow: fill in course details → upload thumbnail → register on Stellar via Freighter → submit for admin review. The form generates a unique `courseId` automatically.

---

## Setup

```bash
cp .env.example .env.local   # fill in contract ID + backend URL
npm install
npm run dev                   # → http://localhost:3001
```

Install [Freighter](https://freighter.app) and switch it to Testnet.

For every environment variable and its default, see [docs/configuration.md](docs/configuration.md). For the contract ID, network, and wallet settings, see [docs/stellar-integration.md](docs/stellar-integration.md).

To deploy to production, see [docs/deployment.md](docs/deployment.md).

To integrate with the backend API (base URL, auth, retries, endpoints), see [docs/api-integration.md](docs/api-integration.md).

If something does not work, see [docs/troubleshooting.md](docs/troubleshooting.md).

For how routes, layouts, metadata, and server/client components are organised under `src/app/`, see [docs/app-router.md](docs/app-router.md).

For lesson video player keyboard shortcuts and playback speed controls, see [docs/video-player.md](docs/video-player.md).

---

## Testing

The testing strategy, file conventions, and CI mapping are documented in
[docs/testing.md](docs/testing.md).

### Unit & Component Tests (Vitest)

```bash
npm run test
```

### End-to-End Tests (Playwright)

Run the functional E2E suite across desktop Chromium, Firefox, and WebKit, plus
mobile Chrome and Safari:

```bash
npm run test:e2e
```

Open the Playwright UI for interactive test authoring and debugging:

```bash
npm run test:e2e:ui
```

### Visual Regression Tests

Visual regression tests use Playwright's `toHaveScreenshot` to catch accidental layout changes on the homepage and course detail page. Baseline screenshots are stored in `e2e/screenshots/`.

#### Run visual tests only

```bash
npx playwright test --project=visual
```

This runs tests tagged with `@visual` across three viewports:
- **Mobile**: 375px × 667px
- **Tablet**: 768px × 1024px
- **Desktop**: 1280px × 800px

#### Update baseline screenshots

After making intentional UI changes, regenerate and commit the new baselines:

```bash
npx playwright test --project=visual --update-snapshots
```

Then commit the updated files in `e2e/screenshots/` to the repository.

> **Note:** The visual project is excluded from the standard E2E CI run until Linux baseline screenshots are committed. Generate baselines on Ubuntu Linux so platform-specific rendering differences do not cause false failures.

#### CI Integration

Functional E2E tests run automatically in GitHub Actions on every push and pull request across the browser matrix. When visual baselines are available, run the visual project separately. Failed E2E runs upload:
- The Playwright HTML report (with side-by-side diffs)
- Test traces for debugging

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for local setup, branch and commit conventions, running
Storybook, and the PR checklist.

---

## Feature Specs (`.kiro/`)

`.kiro/specs/` contains feature design documents written with the [Kiro](https://kiro.dev) spec workflow. Each folder holds the design for one feature:

- `cart-checkout/`
- `notification-system/`
- `responsive-breakpoints/`
- `user-profile-settings/`
- `video-player/` (includes `bugfix.md` and `tasks.md`)

These are reference documents for contributors. The build, tests, and tooling do not read them. Task checklists in `tasks.md` may not match the current code, so verify against `src/` before relying on them. Update a spec when its feature design changes.

---

## Archived Code (`_app_backup/`)

`_app_backup/` holds one archived page, `instructor/dashboard/page.tsx`, with placeholder revenue data. The app does not use it. It sits outside `src/app/`, so Next.js does not route it, and nothing imports it. You can safely ignore it.

`tsconfig.json` still includes every `.tsx` file, so TypeScript checks this page with the rest of the project. Keep it type-correct until someone removes the directory.

---

## License

MIT

## Robots.txt

Next.js generates `/robots.txt` from `src/app/robots.ts` using the App Router Metadata API. Public routes (`/`, `/courses`, `/categories/*`, `/about`, `/teach`, and `/teams`) are allowed; dashboard, checkout, API, authentication, and Next.js internal paths are disallowed. The generated file advertises `https://sorobanlard.com/sitemap.xml`.

## Sitemap

`src/app/sitemap.ts` generates `/sitemap.xml` at request time (revalidated hourly) from the static routes in `PUBLIC_ROUTES` (`src/lib/seo.ts`), every category as `/categories/[slug]`, and every published course as `/courses/[id]`. If the API is unreachable, categories and courses are omitted and the static routes are still served. Set `NEXT_PUBLIC_SITE_URL` per environment so the URLs point at the right origin. Tests: `src/app/sitemap.test.ts`.

## Structured data (courses)

Course detail pages emit a `schema.org/Course` JSON-LD `<script>` from `src/app/courses/[id]/layout.tsx`, built by `buildCourseJsonLd` in `src/lib/structured-data.ts`. Optional properties (`image`, `educationalLevel`, `about`, `instructor`, `aggregateRating`, `courseWorkload`) are only emitted when the API provides them, and `aggregateRating` requires at least one review. `totalDuration` (seconds) becomes an ISO 8601 `courseWorkload`, and `offers.category` is `Free` or `Paid` from the price. Tests: `src/lib/structured-data.test.ts`.

## Handsoff notes

<!-- handsoff-issue-43 -->
- #43: Cover the Reviews barrel components with tests: RatingSummary, ReviewFilter, ReviewForm, ReviewSection, ReviewsList

<!-- handsoff-issue-46 -->
- #46: Add tests for the checkout barrel components not yet covered
