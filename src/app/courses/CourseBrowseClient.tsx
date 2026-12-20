'use client';

import { Suspense, useEffect, useState, useCallback, useMemo } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { SlidersHorizontal, X } from 'lucide-react';
import { coursesApi } from '@/lib/api/services';
import { COURSES_PAGE_SIZE } from './constants';
import { CourseCard } from '@/components/courses/CourseCard';
import { CourseCardSkeleton } from '@/components/skeletons';
import { FilterSidebar } from '@/components/courses/FilterSidebar';
import { Pagination } from '@/components/ui/Pagination';
import { Breadcrumb } from '@/components/ui';
import { CompareBar } from '@/components/courses/CompareBar';
import { useInfiniteScroll } from '@/lib/hooks/useInfiniteScroll';
import { durationToBucket } from '@/lib/hooks/use-search-store';
import { cn } from '@/lib/utils';
import type { Course, Category } from '@/types';

const PAGE_SIZE = COURSES_PAGE_SIZE;

// ── Active filter chip ────────────────────────────────────────────
function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-pill bg-saffron-50 text-saffron-700 text-xs font-medium border border-saffron-200">
      {label}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${label} filter`}
        className="hover:text-saffron-900 transition-colors"
      >
        <X className="w-3 h-3" />
      </button>
    </span>
  );
}

// ── Main page ─────────────────────────────────────────────────────
export default function CourseBrowsePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-ink-50 px-4 py-8 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl animate-pulse space-y-6">
            <div className="h-8 w-48 rounded bg-ink-100" />
            <div className="h-12 w-full max-w-lg rounded-xl bg-ink-100" />
            <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
              <div className="h-80 rounded-xl bg-ink-100" />
              <div className="space-y-4">
                <div className="h-10 w-40 rounded bg-ink-100" />
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {Array.from({ length: 6 }).map((_, index) => (
                    <div key={index} className="h-56 rounded-xl bg-ink-100" />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      }
    >
      <CourseBrowsePageContent />
    </Suspense>
  );
}

function CourseBrowsePageContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchParamsKey = searchParams.toString();

  const filters = useMemo(
    () => parseCourseDiscoveryParams(new URLSearchParams(searchParamsKey)),
    [searchParamsKey],
  );
  const { search, category, level, price, rating, duration, sort, page } = filters;

  const discoveryFilters = useMemo(
    () => ({ search, category, level, price, rating, duration, sort, page: 1 }),
    [search, category, level, price, rating, duration, sort],
  );
  const fullCatalogue = needsFullCatalogue(discoveryFilters);
  const requestPage = fullCatalogue ? 1 : page;

  const [courses, setCourses] = useState<Course[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Filter changes replace the history entry and return to page 1.
  const updateParams = useCallback(
    (updates: Record<string, string>, options?: { resetPage?: boolean }) => {
      const params = new URLSearchParams(searchParams.toString());
      if (options?.resetPage) params.delete('page');
      Object.entries(updates).forEach(([key, value]) => {
        if (value) params.set(key, value);
        else params.delete(key);
      });
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [router, pathname, searchParams],
  );

  const updateFilters = useCallback(
    (updates: Record<string, string>) => updateParams(updates, { resetPage: true }),
    [updateParams],
  );

  // Fetch categories once
  useEffect(() => {
    coursesApi.getCategories().then(setCategories).catch(() => {});
  }, []);

  // Helper: apply client-side sort & price filter
  const applyClientFilters = useCallback((data: Course[]): Course[] => {
    let sorted = [...data];
    if (urlSort === 'popular') {
      sorted.sort((a, b) => (b.totalEnrollments ?? 0) - (a.totalEnrollments ?? 0));
    } else if (urlSort === 'newest') {
      sorted.sort((a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
    }
    if (urlPrice) {
      sorted = sorted.filter((c) => {
        const p = Number(c.price);
        if (urlPrice === 'free') return p === 0;
        if (urlPrice === 'under20') return p > 0 && p < 20;
        if (urlPrice === '20to50') return p >= 20 && p <= 50;
        if (urlPrice === 'over50') return p > 50;
        return true;
      });
    }
    if (urlRating) {
      const minRating = Number(urlRating);
      if (!isNaN(minRating)) {
        sorted = sorted.filter((c) => (c.rating ?? 0) >= minRating);
      }
    }
    if (urlDuration) {
      sorted = sorted.filter((c) => durationToBucket(c.totalDuration ?? 0) === urlDuration);
    }
    return sorted;
  }, [urlSort, urlPrice, urlRating, urlDuration]);

  // Initial / filter change fetch
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(false);

    const baseQuery = {
      category: category || undefined,
      level: level || undefined,
      search: search || undefined,
    };

    async function load() {
      try {
        if (fullCatalogue) {
          const first = await coursesApi.list({ ...baseQuery, page: 1, limit: PAGE_SIZE });
          const serverTotal = first.meta?.total ?? first.data.length;
          const serverPages = Math.max(
            1,
            first.meta?.totalPages ?? Math.ceil(serverTotal / PAGE_SIZE),
          );
          const rest = serverPages > 1
            ? await Promise.all(
                Array.from({ length: serverPages - 1 }, (_, index) =>
                  coursesApi.list({ ...baseQuery, page: index + 2, limit: PAGE_SIZE }),
                ),
              )
            : [];
          if (cancelled) return;

          const result = applyCourseDiscovery(
            dedupeCourses([first, ...rest].flatMap((response) => response.data)),
            discoveryFilters,
          );
          setCourses(result);
          setTotal(result.length);
          setTotalPages(Math.max(1, Math.ceil(result.length / PAGE_SIZE)));
        } else {
          const response = await coursesApi.list({ ...baseQuery, page: requestPage, limit: PAGE_SIZE });
          if (cancelled) return;
          const serverTotal = response.meta?.total ?? response.data.length;
          setCourses(dedupeCourses(response.data));
          setTotal(serverTotal);
          setTotalPages(
            Math.max(1, response.meta?.totalPages ?? Math.ceil(serverTotal / PAGE_SIZE)),
          );
        }
      } catch {
        if (cancelled) return;
        setCourses([]);
        setTotal(0);
        setTotalPages(1);
        setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [category, level, search, requestPage, fullCatalogue, reloadKey, discoveryFilters]);

  // Keep the URL and the rendered page in sync when a deep link points past
  // the last page of results.
  const activePage = Math.min(Math.max(1, page), totalPages);
  useEffect(() => {
    if (loading || page <= totalPages) return;
    updateParams({ page: totalPages === 1 ? '' : String(totalPages) });
  }, [loading, page, totalPages, updateParams]);

  const visibleCourses = fullCatalogue
    ? courses.slice((activePage - 1) * PAGE_SIZE, activePage * PAGE_SIZE)
    : courses;

  const activeChips: { key: string; label: string; clear: () => void }[] = [];
  if (search) activeChips.push({ key: 'search', label: `"${search}"`, clear: () => updateFilters({ search: '' }) });
  if (category) activeChips.push({ key: 'category', label: category, clear: () => updateFilters({ category: '' }) });
  if (level) activeChips.push({ key: 'level', label: level, clear: () => updateFilters({ level: '' }) });
  if (price) {
    activeChips.push({
      key: 'price',
      label: getPriceFilterLabel(price),
      clear: () => updateFilters({ price: '' }),
    });
  }
  if (rating !== null) {
    activeChips.push({
      key: 'rating',
      label: `★ ${rating.toFixed(1)} & up`,
      clear: () => updateFilters({ rating: '' }),
    });
  }
  if (duration) {
    activeChips.push({
      key: 'duration',
      label: getDurationFilterLabel(duration),
      clear: () => updateFilters({ duration: '' }),
    });
  }

  const clearAll = () =>
    updateFilters({
      search: '',
      category: '',
      level: '',
      price: '',
      rating: '',
      duration: '',
      sort: '',
    });

  const sidebarActiveCount = [
    category,
    level,
    price,
    rating !== null ? 'rating' : '',
    duration,
  ].filter(Boolean).length;

  return (
    <div className="min-h-screen bg-ink-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        <Breadcrumb
          items={[
            { label: 'Home', href: '/' },
            { label: 'Courses', href: '/courses' },
            { label: 'Browse Courses' },
          ]}
          className="mb-4"
        />

        {/* ── Page header ── */}
        <div className="mb-6">
          <h1 className="section-heading mb-1">Browse Courses</h1>
          <p className="text-sm text-ink-400">
            Discover skills from expert instructors across Africa and beyond.
          </p>
        </div>

        {/* ── Search bar ── */}
        <div className="mb-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              updateFilters({ search: ((fd.get('q') as string) ?? '').trim() });
            }}
            className="flex gap-2 max-w-lg"
          >
            <input
              name="q"
              type="search"
              aria-label="Search courses"
              defaultValue={search}
              key={search}
              placeholder="Search courses…"
              className="input flex-1"
            />
            <button type="submit" className="btn-primary px-5">
              Search
            </button>
          </form>
        </div>

        <div className="flex gap-6 items-start">

          {/* ── Filter sidebar ── */}
          <FilterSidebar
            open={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
            categories={categories}
            activeCategory={category}
            activeLevel={level}
            activePrice={price}
            activeRating={rating === null ? '' : rating.toFixed(1)}
            activeDuration={duration}
            onCategory={(v) => updateFilters({ category: v })}
            onLevel={(v) => updateFilters({ level: v })}
            onPrice={(v) => updateFilters({ price: v })}
            onRating={(v) => updateFilters({ rating: v })}
            onDuration={(v) => updateFilters({ duration: v })}
            onClearAll={clearAll}
          />

          {/* ── Main content ── */}
          <div className="flex-1 min-w-0">

            {/* Toolbar: results count + sort + mobile filter toggle */}
            <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
              <div className="flex items-center gap-3 flex-wrap">
                {/* Mobile filter button */}
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  className="lg:hidden btn-secondary flex items-center gap-2 text-sm"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  Filters
                  {sidebarActiveCount > 0 && (
                    <span className="w-4 h-4 rounded-full bg-saffron-500 text-white text-[10px] flex items-center justify-center">
                      {sidebarActiveCount}
                    </span>
                  )}
                </button>

                {/* Results count */}
                <p className="text-sm text-ink-500" role="status" aria-live="polite">
                  {loading ? (
                    <span className="inline-block w-24 h-4 rounded bg-ink-100 animate-pulse" />
                  ) : error ? (
                    'Could not load results'
                  ) : (
                    <>
                      <span className="font-semibold text-ink-900">{total.toLocaleString()}</span>{' '}
                      {total === 1 ? 'result' : 'results'}
                    </>
                  )}
                </p>
              </div>

              {/* Sort dropdown */}
              <select
                value={sort}
                onChange={(e) => updateFilters({ sort: e.target.value })}
                className="select w-auto text-sm"
                aria-label="Sort courses"
              >
                {COURSE_SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>

            {/* Active filter chips */}
            {activeChips.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-5">
                {activeChips.map((chip) => (
                  <FilterChip key={chip.key} label={chip.label} onRemove={chip.clear} />
                ))}
                <button
                  type="button"
                  onClick={clearAll}
                  className="text-xs text-ink-400 hover:text-ink-700 underline self-center"
                >
                  Clear all
                </button>
              </div>
            )}

            {/* ── Course grid ── */}
            {loading ? (
              /* First-page skeleton — 4-column grid of 8 cards */
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {Array.from({ length: 8 }).map((_, i) => (
                  <CourseCardSkeleton key={i} />
                ))}
              </div>
            ) : error ? (
              <div className="card p-14 text-center" role="alert">
                <p className="text-sm font-medium text-ink-700">Could not load courses</p>
                <p className="text-xs text-ink-400 mt-1">
                  Check your connection and try again.
                </p>
                <button
                  type="button"
                  onClick={() => setReloadKey((key) => key + 1)}
                  className="btn-primary mt-4 inline-flex"
                >
                  Try again
                </button>
              </div>
            ) : visibleCourses.length === 0 ? (
              <div className="card p-14 text-center">
                <p className="text-sm font-medium text-ink-700">No courses found</p>
                <p className="text-xs text-ink-400 mt-1">
                  Try adjusting your filters or search term.
                </p>
                {activeChips.length > 0 && (
                  <button type="button" onClick={clearAll} className="btn-primary mt-4 inline-flex">
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {visibleCourses.map((course, index) => (
                  <CourseCard
                    key={course.id}
                    course={course}
                    priority={index < 4}
                  />
                ))}
              </div>
            )}

            {/* Pagination */}
            {!loading && !error && (
              <Pagination
                currentPage={activePage}
                totalPages={totalPages}
                onPageChange={(nextPage) =>
                  updateParams({ page: nextPage === 1 ? '' : String(nextPage) })
                }
                updateUrl={false}
                className="mt-10"
              />
            )}
          </div>
        </div>
      </div>
      <CompareBar />
    </div>
  );
}
