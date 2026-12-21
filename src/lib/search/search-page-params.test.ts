import { describe, expect, it } from 'vitest';
import { buildSearchPageParams, parseSearchPageParams } from './search-page-params';
import type { SearchPageUrlState } from './search-page-params';

const defaults: SearchPageUrlState = {
  query: '',
  sortBy: 'relevance',
  selectedCategories: [],
  selectedLevels: [],
  selectedDurations: [],
  priceRange: { min: 0, max: null },
  minRating: 0,
  page: 1,
};

describe('parseSearchPageParams', () => {
  it('returns defaults for an empty query string', () => {
    expect(parseSearchPageParams(new URLSearchParams())).toEqual(defaults);
  });

  it('parses every supported search parameter', () => {
    const params = new URLSearchParams();
    params.set('q', '  tailoring  ');
    params.append('category', 'Tailoring');
    params.append('category', 'Baking');
    params.append('category', 'Tailoring');
    params.append('level', 'Beginner');
    params.append('level', 'Intermediate');
    params.append('duration', 'short');
    params.append('duration', 'medium');
    params.set('minPrice', '1000');
    params.set('maxPrice', '5000');
    params.set('rating', '4.5');
    params.set('sort', 'rating');
    params.set('page', '3');

    expect(parseSearchPageParams(params)).toEqual({
      query: 'tailoring',
      sortBy: 'rating',
      selectedCategories: ['Tailoring', 'Baking'],
      selectedLevels: ['Beginner', 'Intermediate'],
      selectedDurations: ['short', 'medium'],
      priceRange: { min: 1000, max: 5000 },
      minRating: 4.5,
      page: 3,
    });
  });

  it('ignores invalid values and clamps price bounds', () => {
    const parsed = parseSearchPageParams(
      new URLSearchParams(
        'q=%20%20&category=%20&level=Expert&duration=forever&minPrice=-50&maxPrice=999999&rating=9&sort=random&page=-2',
      ),
    );

    expect(parsed).toEqual({
      ...defaults,
      priceRange: { min: 0, max: 10000 },
    });
  });

  it('keeps maxPrice at least minPrice', () => {
    const parsed = parseSearchPageParams(new URLSearchParams('minPrice=4000&maxPrice=1000'));
    expect(parsed.priceRange).toEqual({ min: 4000, max: 4000 });
  });

  it('ignores non-numeric rating, price and page values', () => {
    const parsed = parseSearchPageParams(
      new URLSearchParams('rating=abc&minPrice=abc&maxPrice=abc&page=abc'),
    );
    expect(parsed).toEqual(defaults);
  });
});

describe('buildSearchPageParams', () => {
  it('omits all default values', () => {
    expect(buildSearchPageParams(defaults).toString()).toBe('');
  });

  it('serializes active filters and page in a canonical order', () => {
    const state: SearchPageUrlState = {
      query: ' tailoring ',
      sortBy: 'price-low',
      selectedCategories: ['Tailoring', 'Baking'],
      selectedLevels: ['Intermediate'],
      selectedDurations: ['long', 'short'],
      priceRange: { min: 500, max: 2500 },
      minRating: 4,
      page: 2,
    };

    expect(buildSearchPageParams(state).toString()).toBe(
      'q=tailoring&category=Tailoring&category=Baking&level=Intermediate&duration=long&duration=short&minPrice=500&maxPrice=2500&rating=4&sort=price-low&page=2',
    );
  });

  it('round-trips through parseSearchPageParams', () => {
    const state: SearchPageUrlState = {
      query: 'makeup',
      sortBy: 'popular',
      selectedCategories: ['Makeup Artistry'],
      selectedLevels: ['Beginner'],
      selectedDurations: ['medium'],
      priceRange: { min: 0, max: 4000 },
      minRating: 3.5,
      page: 4,
    };

    const encoded = buildSearchPageParams(state);
    expect(parseSearchPageParams(new URLSearchParams(encoded.toString()))).toEqual(state);
  });

  it('drops unknown durations and clamps out-of-range prices', () => {
    const encoded = buildSearchPageParams({
      ...defaults,
      selectedDurations: ['forever' as never],
      priceRange: { min: -100, max: 20000 },
    });

    expect(encoded.toString()).toBe('maxPrice=10000');
  });
});
