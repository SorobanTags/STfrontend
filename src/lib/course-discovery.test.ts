import { describe, expect, it } from 'vitest';
import {
  applyCourseDiscovery,
  dedupeCourses,
  getActiveFilterCount,
  getDurationBucket,
  getDurationFilterLabel,
  getPriceFilterLabel,
  matchesDuration,
  durationBucket,
  matchesPrice,
  needsFullCatalogue,
  parseCourseDiscoveryParams,
  sortCourses,
  type CourseDiscoveryFilters,
} from './course-discovery';
import type { Course } from '@/types';

function makeCourse(overrides: Partial<Course> & { id: string }): Course {
  return {
    instructorAddress: 'GINSTRUCTOR',
    title: `Course ${overrides.id}`,
    description: null,
    category: 'Tailoring',
    level: 'Beginner',
    language: 'en',
    thumbnailUrl: null,
    previewVideoUrl: null,
    price: 0,
    platformFeePercent: 5,
    status: 'ACTIVE',
    totalLessons: 1,
    totalDuration: 3600,
    totalEnrollments: 0,
    totalRevenue: 0,
    txHash: null,
    approvedAt: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    instructor: { name: 'Instructor', stellarAddress: 'GINSTRUCTOR', avatarUrl: null },
    modules: [],
    _count: { enrollments: 0 },
    ...overrides,
  };
}

function filters(overrides: Partial<CourseDiscoveryFilters> = {}): CourseDiscoveryFilters {
  return {
    search: '',
    category: '',
    level: '',
    price: '',
    rating: null,
    duration: '',
    sort: 'relevant',
    page: 1,
    ...overrides,
  };
}

describe('parseCourseDiscoveryParams', () => {
  it('returns defaults for an empty query string', () => {
    expect(parseCourseDiscoveryParams(new URLSearchParams())).toEqual({
      search: '',
      category: '',
      level: '',
      price: '',
      rating: null,
      duration: '',
      sort: 'relevant',
      page: 1,
    });
  });

  it('parses every supported filter', () => {
    const parsed = parseCourseDiscoveryParams(
      new URLSearchParams(
        'search=tailoring&category=Baking&level=Intermediate&price=under20&rating=4.5&duration=medium&sort=rated&page=3',
      ),
    );

    expect(parsed).toEqual({
      search: 'tailoring',
      category: 'Baking',
      level: 'Intermediate',
      price: 'under20',
      rating: 4.5,
      duration: 'medium',
      sort: 'rated',
      page: 3,
    });
  });

  it('ignores invalid enum values, ratings and pagination values', () => {
    const parsed = parseCourseDiscoveryParams(
      new URLSearchParams(
        'search=%20%20&level=Expert&price=cheap&rating=7&duration=forever&sort=random&page=-2',
      ),
    );

    expect(parsed).toEqual({
      search: '',
      category: '',
      level: '',
      price: '',
      rating: null,
      duration: '',
      sort: 'relevant',
      page: 1,
    });
  });

  it('falls back to page 1 for non-numeric pages', () => {
    expect(parseCourseDiscoveryParams(new URLSearchParams('page=abc')).page).toBe(1);
    expect(parseCourseDiscoveryParams(new URLSearchParams('page=0')).page).toBe(1);
  });
});

describe('matchesPrice', () => {
  it('matches each price band at its boundaries', () => {
    expect(matchesPrice(0, 'free')).toBe(true);
    expect(matchesPrice(0.01, 'free')).toBe(false);

    expect(matchesPrice(0, 'under20')).toBe(false);
    expect(matchesPrice(0.01, 'under20')).toBe(true);
    expect(matchesPrice(19.99, 'under20')).toBe(true);
    expect(matchesPrice(20, 'under20')).toBe(false);

    expect(matchesPrice(20, '20to50')).toBe(true);
    expect(matchesPrice(50, '20to50')).toBe(true);
    expect(matchesPrice(19.99, '20to50')).toBe(false);
    expect(matchesPrice(50.01, '20to50')).toBe(false);

    expect(matchesPrice(50.01, 'over50')).toBe(true);
    expect(matchesPrice(50, 'over50')).toBe(false);
  });

  it('accepts every price when no band is selected', () => {
    expect(matchesPrice(0, '')).toBe(true);
    expect(matchesPrice(123.45, '')).toBe(true);
  });
});

describe('matchesDuration', () => {
  it('covers the timeline without gaps or overlaps', () => {
    expect(matchesDuration(0, 'short')).toBe(true);
    expect(matchesDuration(3 * 3600 - 1, 'short')).toBe(true);
    expect(matchesDuration(3 * 3600, 'short')).toBe(false);

    expect(matchesDuration(3 * 3600, 'medium')).toBe(true);
    expect(matchesDuration(7 * 3600 - 1, 'medium')).toBe(true);
    expect(matchesDuration(7 * 3600, 'medium')).toBe(false);

    expect(matchesDuration(7 * 3600, 'long')).toBe(true);
    expect(matchesDuration(100 * 3600, 'long')).toBe(true);
    expect(matchesDuration(7 * 3600 - 1, 'long')).toBe(false);
  });

  it('accepts every duration when no bucket is selected', () => {
    expect(matchesDuration(0, '')).toBe(true);
    expect(matchesDuration(12 * 3600, '')).toBe(true);
  });

  it('derives the same bucket that matchesDuration filters by', () => {
    for (const totalSeconds of [0, 3 * 3600 - 1, 3 * 3600, 7 * 3600 - 1, 7 * 3600]) {
      const bucket = getDurationBucket(totalSeconds);
      expect(matchesDuration(totalSeconds, bucket)).toBe(true);
    }
    expect(getDurationBucket(Number.NaN)).toBe('short');
  });
});

describe('durationBucket', () => {
  it('assigns the same timeline as matchesDuration', () => {
    expect(durationBucket(0)).toBe('short');
    expect(durationBucket(3 * 3600 - 1)).toBe('short');
    expect(durationBucket(3 * 3600)).toBe('medium');
    expect(durationBucket(7 * 3600 - 1)).toBe('medium');
    expect(durationBucket(7 * 3600)).toBe('long');

    for (const seconds of [0, 3 * 3600 - 1, 3 * 3600, 7 * 3600 - 1, 7 * 3600]) {
      const bucket = durationBucket(seconds);
      expect(matchesDuration(seconds, bucket)).toBe(true);
    }
  });
});

describe('applyCourseDiscovery', () => {
  const catalogue = [
    makeCourse({
      id: 'cheap-short',
      price: 10,
      rating: 4.8,
      reviewCount: 10,
      totalDuration: 1800,
      totalEnrollments: 40,
      createdAt: '2026-01-01T00:00:00.000Z',
    }),
    makeCourse({
      id: 'mid-medium',
      price: 35,
      rating: 4.4,
      reviewCount: 50,
      totalDuration: 5 * 3600,
      totalEnrollments: 300,
      createdAt: '2026-03-01T00:00:00.000Z',
    }),
    makeCourse({
      id: 'premium-long',
      price: 80,
      rating: 4.9,
      reviewCount: 5,
      totalDuration: 12 * 3600,
      totalEnrollments: 10,
      createdAt: '2026-02-01T00:00:00.000Z',
    }),
  ];

  it('combines price, rating and duration filters', () => {
    const result = applyCourseDiscovery(
      catalogue,
      filters({ price: 'under20', rating: 4.5, duration: 'short' }),
    );
    expect(result.map((course) => course.id)).toEqual(['cheap-short']);
  });

  it('returns a new array and preserves API order for relevance', () => {
    const result = applyCourseDiscovery(catalogue, filters());
    expect(result).not.toBe(catalogue);
    expect(result.map((course) => course.id)).toEqual([
      'cheap-short',
      'mid-medium',
      'premium-long',
    ]);
  });

  it('sorts by rating with review count as the tie-breaker', () => {
    const courses = [
      makeCourse({ id: 'a', rating: 4.5, reviewCount: 2 }),
      makeCourse({ id: 'b', rating: 4.5, reviewCount: 20 }),
      makeCourse({ id: 'c', rating: 4.9, reviewCount: 1 }),
    ];
    expect(sortCourses(courses, 'rated').map((course) => course.id)).toEqual(['c', 'b', 'a']);
  });

  it('sorts by popularity using enrollments with a legacy _count fallback', () => {
    const courses = [
      makeCourse({ id: 'a', totalEnrollments: 5 }),
      makeCourse({ id: 'b', totalEnrollments: 0, _count: { enrollments: 25 } }),
      makeCourse({ id: 'c', totalEnrollments: 15 }),
    ];
    expect(sortCourses(courses, 'popular').map((course) => course.id)).toEqual(['b', 'c', 'a']);
  });

  it('sorts newest first using publishedAt when present', () => {
    const courses = [
      makeCourse({ id: 'old', createdAt: '2026-01-01T00:00:00.000Z' }),
      makeCourse({
        id: 'published',
        createdAt: '2025-01-01T00:00:00.000Z',
        publishedAt: '2026-06-01T00:00:00.000Z',
      }),
      makeCourse({ id: 'middle', createdAt: '2026-03-01T00:00:00.000Z' }),
    ];
    expect(sortCourses(courses, 'newest').map((course) => course.id)).toEqual([
      'published',
      'middle',
      'old',
    ]);
  });
});

describe('catalogue helpers', () => {
  it('detects when server-side pagination alone cannot answer the query', () => {
    expect(needsFullCatalogue(filters())).toBe(false);
    expect(needsFullCatalogue(filters({ category: 'Baking', search: 'cake' }))).toBe(false);
    expect(needsFullCatalogue(filters({ price: 'free' }))).toBe(true);
    expect(needsFullCatalogue(filters({ rating: 4.5 }))).toBe(true);
    expect(needsFullCatalogue(filters({ duration: 'long' }))).toBe(true);
    expect(needsFullCatalogue(filters({ sort: 'popular' }))).toBe(true);
  });

  it('deduplicates courses by id while keeping the first occurrence', () => {
    const first = makeCourse({ id: 'same', title: 'First' });
    const second = makeCourse({ id: 'same', title: 'Second' });
    const other = makeCourse({ id: 'other', title: 'Other' });

    expect(dedupeCourses([first, second, other]).map((course) => course.title)).toEqual([
      'First',
      'Other',
    ]);
  });

  it('counts active sidebar filters but not search or sort', () => {
    expect(
      getActiveFilterCount(
        filters({
          search: 'cake',
          sort: 'newest',
          category: 'Baking',
          level: 'Beginner',
          price: 'free',
          rating: 4,
          duration: 'short',
        }),
      ),
    ).toBe(5);
  });

  it('formats price and duration chip labels', () => {
    expect(getPriceFilterLabel('20to50')).toBe('$20 – $50');
    expect(getDurationFilterLabel('short')).toBe('Under 3h');
    expect(getDurationFilterLabel('medium')).toBe('3–7h');
    expect(getDurationFilterLabel('long')).toBe('7h+');
  });
});
