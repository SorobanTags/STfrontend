# Issue #250 — Course categories landing pages

## What was added

- **Index page:** `/categories` (`src/app/categories/page.tsx`) — a server component that
  lists every category as a card with its icon, description and course count, linking to
  the existing `/categories/[slug]` page. If the categories API returns nothing, it falls
  back to the static set in `CATEGORY_META` (no counts shown).
- **Data:** reuses `getCategoriesForSitemap()` from `src/lib/api/server.ts` (cached, returns
  `[]` on failure). Slugs are built the same way as the existing category routes
  (`name.toLowerCase().replace(/\s+/g, '-')`).
- **Discoverability:** `/categories` added to `PUBLIC_ROUTES` (sitemap), and an
  "All categories" link added to the header's Categories mega menu.
- **Metadata:** the page sets canonical metadata via `buildMetadata`.
- **Shared meta:** `CATEGORY_META` and `getCategoryMeta` moved from
  `src/components/category/CategoryHero.tsx` (a `'use client'` module) to
  `src/lib/category-meta.ts`. `CategoryHero` re-exports them, so existing imports still work.
  The move lets server components call `getCategoryMeta` safely.
- **Tests:** `src/app/categories/__tests__/page.test.tsx`.

## Not covered

- Category pages (`/categories/[slug]`) are unchanged.
- `src/app/categories/[slug]/page.tsx` still imports from `CategoryHero`; it can switch to
  `@/lib/category-meta` in a follow-up.
