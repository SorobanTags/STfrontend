import { COURSE_LEVELS } from '@/lib/course-discovery';
import {
  DEFAULT_PRICE_RANGE,
  MAX_PRICE_FILTER_CENTS,
  type DurationBucket,
  type PriceRange,
  type SortOption,
} from '@/lib/hooks/use-search-store';

const SORT_VALUES = new Set<SortOption>([
  'relevance',
  'rating',
  'popular',
  'newest',
  'price-low',
  'price-high',
]);

const DURATION_VALUES = new Set<DurationBucket>(['short', 'medium', 'long']);
const LEVEL_VALUES = new Set<string>(COURSE_LEVELS);

export interface SearchPageUrlState {
  query: string;
  sortBy: SortOption;
  selectedCategories: string[];
  selectedLevels: string[];
  selectedDurations: DurationBucket[];
  priceRange: PriceRange;
  minRating: number;
  page: number;
}

interface SearchParamsReader {
  get(name: string): string | null;
  getAll(name: string): string[];
}

function unique<T>(values: T[]): T[] {
  return Array.from(new Set(values));
}

function parsePriceCents(raw: string | null): number | null {
  if (raw === null || raw.trim() === '') return null;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return null;
  return Math.min(MAX_PRICE_FILTER_CENTS, Math.max(0, Math.round(parsed)));
}

export function parseSearchPageParams(params: SearchParamsReader): SearchPageUrlState {
  const query = (params.get('q') ?? '').trim();

  const selectedCategories = unique(
    params
      .getAll('category')
      .map((value) => value.trim())
      .filter(Boolean),
  );

  const selectedLevels = unique(
    params
      .getAll('level')
      .map((value) => value.trim())
      .filter((value) => LEVEL_VALUES.has(value)),
  );

  const selectedDurations = unique(
    params
      .getAll('duration')
      .map((value) => value.trim())
      .filter((value): value is DurationBucket => DURATION_VALUES.has(value as DurationBucket)),
  );

  const minPrice = parsePriceCents(params.get('minPrice')) ?? DEFAULT_PRICE_RANGE.min;
  const parsedMaxPrice = parsePriceCents(params.get('maxPrice'));
  const maxPrice = parsedMaxPrice === null ? null : Math.max(minPrice, parsedMaxPrice);

  const rawRating = params.get('rating');
  const parsedRating = rawRating === null || rawRating.trim() === '' ? Number.NaN : Number(rawRating);
  const minRating =
    Number.isFinite(parsedRating) && parsedRating >= 0 && parsedRating <= 5 ? parsedRating : 0;

  const rawSort = (params.get('sort') ?? '').trim();
  const sortBy = SORT_VALUES.has(rawSort as SortOption)
    ? (rawSort as SortOption)
    : 'relevance';

  const parsedPage = Number.parseInt(params.get('page') ?? '', 10);
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

  return {
    query,
    sortBy,
    selectedCategories,
    selectedLevels,
    selectedDurations,
    priceRange: { min: minPrice, max: maxPrice },
    minRating,
    page,
  };
}

export function buildSearchPageParams(state: SearchPageUrlState): URLSearchParams {
  const params = new URLSearchParams();
  const query = state.query.trim();

  if (query) params.set('q', query);
  state.selectedCategories.forEach((category) => {
    const trimmed = category.trim();
    if (trimmed) params.append('category', trimmed);
  });
  state.selectedLevels.forEach((level) => {
    const trimmed = level.trim();
    if (trimmed) params.append('level', trimmed);
  });
  state.selectedDurations.forEach((duration) => {
    if (DURATION_VALUES.has(duration)) params.append('duration', duration);
  });

  const minPrice = Math.min(
    MAX_PRICE_FILTER_CENTS,
    Math.max(DEFAULT_PRICE_RANGE.min, Math.round(state.priceRange.min)),
  );
  if (minPrice > DEFAULT_PRICE_RANGE.min) params.set('minPrice', String(minPrice));
  if (state.priceRange.max !== null) {
    const maxPrice = Math.min(
      MAX_PRICE_FILTER_CENTS,
      Math.max(minPrice, Math.round(state.priceRange.max)),
    );
    params.set('maxPrice', String(maxPrice));
  }

  if (state.minRating > 0) params.set('rating', String(state.minRating));
  if (state.sortBy !== 'relevance') params.set('sort', state.sortBy);
  if (state.page > 1) params.set('page', String(state.page));

  return params;
}
