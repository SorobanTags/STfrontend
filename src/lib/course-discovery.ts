import type { Course } from '@/types';

export type CoursePriceFilter = '' | 'free' | 'under20' | '20to50' | 'over50';
export type CourseDurationFilter = '' | 'short' | 'medium' | 'long';
export type CourseSort = 'relevant' | 'rated' | 'popular' | 'newest';

export const COURSE_LEVELS = ['Beginner', 'Intermediate', 'Advanced'] as const;

export const COURSE_SORT_OPTIONS: { label: string; value: CourseSort }[] = [
  { label: 'Most Relevant', value: 'relevant' },
  { label: 'Highest Rated', value: 'rated' },
  { label: 'Most Popular', value: 'popular' },
  { label: 'Newest', value: 'newest' },
];

export const COURSE_PRICE_OPTIONS: { label: string; value: Exclude<CoursePriceFilter, ''> }[] = [
  { label: 'Free', value: 'free' },
  { label: 'Under $20', value: 'under20' },
  { label: '$20 – $50', value: '20to50' },
  { label: 'Over $50', value: 'over50' },
];

export const COURSE_DURATION_OPTIONS: {
  label: string;
  chipLabel: string;
  value: Exclude<CourseDurationFilter, ''>;
}[] = [
  { label: 'Under 3 hours', chipLabel: 'Under 3h', value: 'short' },
  { label: '3–7 hours', chipLabel: '3–7h', value: 'medium' },
  { label: '7+ hours', chipLabel: '7h+', value: 'long' },
];

const PRICE_VALUES = new Set<string>(COURSE_PRICE_OPTIONS.map((option) => option.value));
const DURATION_VALUES = new Set<string>(COURSE_DURATION_OPTIONS.map((option) => option.value));
const SORT_VALUES = new Set<string>(COURSE_SORT_OPTIONS.map((option) => option.value));
const LEVEL_VALUES = new Set<string>(COURSE_LEVELS);

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const SHORT_COURSE_MAX_EXCLUSIVE_SECONDS = 3 * HOUR;
const MEDIUM_COURSE_MAX_EXCLUSIVE_SECONDS = 7 * HOUR;

export interface CourseDiscoveryFilters {
  search: string;
  category: string;
  level: string;
  price: CoursePriceFilter;
  rating: number | null;
  duration: CourseDurationFilter;
  sort: CourseSort;
  page: number;
}

export function parseCourseDiscoveryParams(params: Pick<URLSearchParams, 'get'>): CourseDiscoveryFilters {
  const rawPrice = params.get('price') ?? '';
  const rawDuration = params.get('duration') ?? '';
  const rawSort = params.get('sort') ?? '';
  const rawLevel = params.get('level') ?? '';
  const rawRating = params.get('rating');
  const parsedRating = rawRating === null || rawRating.trim() === '' ? Number.NaN : Number(rawRating);
  const parsedPage = Number.parseInt(params.get('page') ?? '', 10);

  return {
    search: (params.get('search') ?? '').trim(),
    category: (params.get('category') ?? '').trim(),
    level: LEVEL_VALUES.has(rawLevel) ? rawLevel : '',
    price: PRICE_VALUES.has(rawPrice) ? (rawPrice as CoursePriceFilter) : '',
    rating:
      Number.isFinite(parsedRating) && parsedRating >= 0 && parsedRating <= 5
        ? parsedRating
        : null,
    duration: DURATION_VALUES.has(rawDuration)
      ? (rawDuration as CourseDurationFilter)
      : '',
    sort: SORT_VALUES.has(rawSort) ? (rawSort as CourseSort) : 'relevant',
    page: Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1,
  };
}

export function matchesPrice(price: number, filter: CoursePriceFilter): boolean {
  switch (filter) {
    case 'free':
      return price === 0;
    case 'under20':
      return price > 0 && price < 20;
    case '20to50':
      return price >= 20 && price <= 50;
    case 'over50':
      return price > 50;
    default:
      return true;
  }
}

export function getDurationBucket(totalSeconds: number): Exclude<CourseDurationFilter, ''> {
  if (Number.isNaN(totalSeconds) || totalSeconds < SHORT_COURSE_MAX_EXCLUSIVE_SECONDS) {
    return 'short';
  }
  if (totalSeconds < MEDIUM_COURSE_MAX_EXCLUSIVE_SECONDS) {
    return 'medium';
  }
  return 'long';
}

export function matchesDuration(totalSeconds: number, filter: CourseDurationFilter): boolean {
  if (filter === '') return true;
  return getDurationBucket(totalSeconds) === filter;
}

export function durationBucket(totalSeconds: number): Exclude<CourseDurationFilter, ''> {
  if (totalSeconds < SHORT_COURSE_MAX_EXCLUSIVE_SECONDS) return 'short';
  if (totalSeconds < MEDIUM_COURSE_MAX_EXCLUSIVE_SECONDS) return 'medium';
  return 'long';
}

const enrollments = (course: Course) =>
  course.totalEnrollments || course._count?.enrollments || 0;

const timestamp = (value: string | null | undefined) => {
  if (!value) return 0;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
};

export function sortCourses(courses: Course[], sort: CourseSort): Course[] {
  const sorted = [...courses];

  switch (sort) {
    case 'rated':
      return sorted.sort(
        (a, b) =>
          (b.rating ?? 0) - (a.rating ?? 0) ||
          (b.reviewCount ?? 0) - (a.reviewCount ?? 0) ||
          enrollments(b) - enrollments(a),
      );
    case 'popular':
      return sorted.sort(
        (a, b) => enrollments(b) - enrollments(a) || (b.rating ?? 0) - (a.rating ?? 0),
      );
    case 'newest':
      return sorted.sort(
        (a, b) =>
          timestamp(b.publishedAt ?? b.createdAt) - timestamp(a.publishedAt ?? a.createdAt),
      );
    case 'relevant':
    default:
      return sorted;
  }
}

export function filterCourses(courses: Course[], filters: CourseDiscoveryFilters): Course[] {
  return courses.filter((course) => {
    const price = Number(course.price);
    return (
      matchesPrice(Number.isFinite(price) ? price : 0, filters.price) &&
      (filters.rating === null || (course.rating ?? 0) >= filters.rating) &&
      matchesDuration(course.totalDuration ?? 0, filters.duration)
    );
  });
}

export function applyCourseDiscovery(
  courses: Course[],
  filters: CourseDiscoveryFilters,
): Course[] {
  return sortCourses(filterCourses(courses, filters), filters.sort);
}

/**
 * Price, rating, duration and non-relevance sorting are not supported by the
 * list endpoint, so they can only be correct over the whole matching set.
 */
export function needsFullCatalogue(filters: CourseDiscoveryFilters): boolean {
  return (
    filters.price !== '' ||
    filters.rating !== null ||
    filters.duration !== '' ||
    filters.sort !== 'relevant'
  );
}

export function dedupeCourses(courses: Course[]): Course[] {
  const seen = new Set<string>();
  return courses.filter((course) => {
    if (seen.has(course.id)) return false;
    seen.add(course.id);
    return true;
  });
}

export function getActiveFilterCount(filters: CourseDiscoveryFilters): number {
  return [
    filters.category,
    filters.level,
    filters.price,
    filters.rating !== null,
    filters.duration,
  ].filter(Boolean).length;
}

export function getPriceFilterLabel(value: CoursePriceFilter): string {
  return COURSE_PRICE_OPTIONS.find((option) => option.value === value)?.label ?? value;
}

export function getDurationFilterLabel(value: CourseDurationFilter): string {
  return (
    COURSE_DURATION_OPTIONS.find((option) => option.value === value)?.chipLabel ?? value
  );
}
