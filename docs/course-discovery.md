# Course discovery and course cards

This document covers the public course catalogue at `/courses`, its URL state, and the
`CourseCard` component used to render each course.

## `/courses` URL state

All catalogue state lives in the query string so filtered and paginated views can be shared,
bookmarked, and restored with browser back/forward.

| Param | Accepted values | Default |
|---|---|---|
| `search` | Any trimmed string | empty |
| `category` | Category name sent to the API | empty |
| `level` | `Beginner`, `Intermediate`, `Advanced` | empty |
| `price` | `free`, `under20`, `20to50`, `over50` | empty |
| `rating` | Number from `0` to `5` (minimum rating) | empty |
| `duration` | `short`, `medium`, `long` | empty |
| `sort` | `relevant`, `rated`, `popular`, `newest` | `relevant` |
| `page` | Positive integer | `1` |

Parsing lives in `src/lib/course-discovery.ts` (`parseCourseDiscoveryParams`). Unknown enum
values, out-of-range ratings, and invalid pages are ignored and fall back to the defaults.

Filter and sort changes use `router.replace(..., { scroll: false })` and remove `page` so users
return to the first page. Pagination updates only `page` (and omits it for page 1). A page
number past the end of the results is rewritten to the last available page.

## `/search` URL state

The legacy search page at `/search` uses the same shareable-URL approach. Its query string is
parsed and serialized by `src/lib/search/search-page-params.ts`; the URL is the source of truth
when the page loads and filter changes write a canonical URL back with
`router.replace(..., { scroll: false })`.

| Param | Accepted values | Default |
|---|---|---|
| `q` | Any trimmed string | empty |
| `category` | Repeatable category names | empty |
| `level` | Repeatable `Beginner`, `Intermediate`, `Advanced` | empty |
| `duration` | Repeatable `short`, `medium`, `long` | empty |
| `minPrice` | Cents from `0` to `10000` | `0` |
| `maxPrice` | Cents from `0` to `10000` (bounded below by `minPrice`) | unbounded |
| `rating` | Number from `0` to `5` (minimum rating) | `0` |
| `sort` | `relevance`, `rating`, `popular`, `newest`, `price-low`, `price-high` | `relevance` |
| `page` | Positive integer | `1` |

Default values are omitted from the canonical URL, unknown enum values are dropped, and the
initial URL is normalized. Filter changes reset `page` to `1` unless the page was supplied by
the URL itself.

Duration filtering in `/search` uses `durationToBucket` from `use-search-store`, which delegates
to `getDurationBucket` in `course-discovery`. Both `/search` and `/courses` therefore bucket
`Course.totalDuration` (seconds) with the same 3h/7h boundaries and labels.

## Filtering, sorting, and pagination

The course list endpoint only understands `category`, `level`, `search`, `page`, and `limit`.
Price, rating, duration, and non-relevance sorting are applied in the browser by
`applyCourseDiscovery`.

When any of those client-side filters or sorts is active (`needsFullCatalogue`), the page:

1. Fetches page 1 of the server query to learn `meta.totalPages`.
2. Fetches the remaining server pages in parallel.
3. Deduplicates courses by id, filters and sorts the whole matching set, and computes the
   filtered total and page count.
4. Slices the current page from that result.

Pagination in this mode does not refetch the catalogue; changing `page` only changes the slice.
When only server-supported filters are active, the page fetches and renders a single server page.
Failed requests show an alert with a retry button instead of an empty catalogue.

Filter boundaries (defined in `matchesPrice` and `matchesDuration`):

- Free: `price === 0`
- Under $20: `0 < price < 20`
- $20 – $50: `20 <= price <= 50`
- Over $50: `price > 50`
- Short: `< 3` hours, Medium: `3` to `< 7` hours, Long: `>= 7` hours
- `Course.totalDuration` is in **seconds**, so duration thresholds use 3 × 3600 and 7 × 3600.
- The `/search` duration filter (`src/lib/hooks/use-search-store.ts`) reuses the same
  `durationBucket` helper from `src/lib/course-discovery.ts`, so both pages classify courses
  identically (including boundary values at exactly 3 h and 7 h) and label buckets with the
  matching ranges.

Sort tie-breakers: `rated` falls back to review count then enrollments; `popular` uses
`totalEnrollments` with `_count.enrollments` as a legacy fallback, then rating; `newest` uses
`publishedAt` with `createdAt` as fallback; `relevant` preserves API order.

## Accessibility and interaction

- Active filters are shown as removable chips; `Clear all` resets search, filters, and sort.
- The result count is announced through an atomic `role="status"` live region
  (`aria-live="polite"`, `aria-atomic="true"`).
- Sidebar filter buttons expose `aria-pressed`; the mobile filter drawer is a labelled modal
  dialog (`role="dialog"`, `aria-modal="true"`) and closes with `Escape`.
- The mobile Filters button exposes `aria-expanded` and `aria-controls="mobile-filter-drawer"`.
  While the drawer is closed it is `aria-hidden` and `inert`, so its controls stay out of the
  tab order and accessibility tree.
- Opening the mobile drawer moves focus to its first control, traps `Tab`/`Shift+Tab` within the
  panel, and locks body scroll. Closing it (including with `Escape`) restores focus to the
  trigger button, or to the element that was focused before opening if no trigger ref is given.
- The mobile Filters button shows the number of active sidebar filters (search and sort are
  excluded).
- `Pagination` receives `updateUrl={false}` because the browse page updates the URL itself.

## `CourseCard`

`src/components/courses/CourseCard.tsx` is memoized and renders an `<article>` with a
stretched-link title: the title link expands over the card with `after:absolute after:inset-0`,
while wishlist, compare, and quick-preview controls sit above it with `z-10` and are not nested
inside the anchor.

Other behaviour:

- Thumbnails use `next/image` with responsive `sizes` (overridable with `imageSizes`) and
  priority only for the first row.
- The compare checkbox has a unique id and an accessible name (`Compare <course title>`).
- Progress is rendered as a progressbar with `aria-valuemin`, `aria-valuemax`,
  `aria-valuenow`, and an accessible label.
- Counts are locale-formatted, zero-price courses show `Free`, and discounts show a percentage
  badge when an original price is higher than the current price.

Tests: `src/lib/course-discovery.test.ts`,
`src/lib/hooks/use-search-store.test.ts`,
`src/app/courses/__tests__/CourseBrowseClient.test.tsx`,
`src/components/courses/CourseCard.test.tsx`,
`src/lib/hooks/use-focus-trap.test.tsx`, and
`src/components/search/FilterDrawer.test.tsx`.
