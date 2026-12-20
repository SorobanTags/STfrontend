import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Course } from '@/types';

const nav = vi.hoisted(() => {
  let params = new URLSearchParams();
  const listeners = new Set<() => void>();
  const applyUrl = (url: string) => {
    const queryIndex = url.indexOf('?');
    params = new URLSearchParams(queryIndex >= 0 ? url.slice(queryIndex + 1) : '');
    listeners.forEach((listener) => listener());
  };
  const replace = vi.fn((url: string) => applyUrl(url));

  return {
    getParams: () => params,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    replace,
    reset: (query = '') => {
      params = new URLSearchParams(query);
      replace.mockClear();
    },
  };
});

vi.mock('next/navigation', async () => {
  const { useSyncExternalStore } = await import('react');
  return {
    useRouter: () => ({ replace: nav.replace, push: vi.fn(), prefetch: vi.fn() }),
    usePathname: () => '/courses',
    useSearchParams: () => {
      useSyncExternalStore(nav.subscribe, nav.getParams, nav.getParams);
      return nav.getParams();
    },
  };
});

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    className,
    'aria-current': ariaCurrent,
  }: {
    href: string;
    children: React.ReactNode;
    className?: string;
    'aria-current'?: 'page' | 'step' | 'location' | 'date' | 'time' | 'true' | 'false';
  }) => (
    <a href={href} className={className} aria-current={ariaCurrent}>
      {children}
    </a>
  ),
}));

vi.mock('@/components/courses/CourseCard', () => ({
  CourseCard: ({ course }: { course: Course }) => (
    <article data-testid="course-card">{course.title}</article>
  ),
}));

vi.mock('@/components/courses/CompareBar', () => ({
  CompareBar: () => null,
}));

const { listMock, getCategoriesMock } = vi.hoisted(() => ({
  listMock: vi.fn(),
  getCategoriesMock: vi.fn(),
}));

vi.mock('@/lib/api/services', () => ({
  coursesApi: {
    list: listMock,
    getCategories: getCategoriesMock,
  },
}));

import CourseBrowsePage from '../CourseBrowseClient';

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
    price: 25,
    platformFeePercent: 5,
    status: 'ACTIVE',
    totalLessons: 4,
    totalDuration: 10 * 3600,
    totalEnrollments: 5,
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

function makeCatalogue(count = 15): Course[] {
  return Array.from({ length: count }, (_, index) => {
    const number = index + 1;
    return makeCourse({
      id: `c${number}`,
      title: `Course c${number}`,
      price: number === 1 || number === 14 ? 0 : 25,
      rating: number === 1 ? 4.8 : number === 14 ? 4.9 : 3.5,
      totalDuration: number === 1 || number === 14 ? 1800 : 10 * 3600,
      totalEnrollments: number === 14 ? 99 : number === 1 ? 10 : 5,
      createdAt: `2026-01-${String(number).padStart(2, '0')}T00:00:00.000Z`,
    });
  });
}

let catalogue: Course[] = [];

function serverList(params: {
  search?: string;
  category?: string;
  level?: string;
  page?: number;
  limit?: number;
} = {}) {
  const { search, category, level } = params;
  const page = params.page ?? 1;
  const limit = params.limit ?? 12;
  const matching = catalogue.filter(
    (course) =>
      (!search || course.title.toLowerCase().includes(search.toLowerCase())) &&
      (!category || course.category === category) &&
      (!level || course.level === level),
  );

  return Promise.resolve({
    data: matching.slice((page - 1) * limit, page * limit),
    meta: {
      total: matching.length,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(matching.length / limit)),
    },
  });
}

function cardTitles() {
  return screen.getAllByTestId('course-card').map((card) => card.textContent);
}

describe('CourseBrowseClient', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    nav.reset();
    catalogue = makeCatalogue();
    listMock.mockImplementation(serverList);
    getCategoriesMock.mockResolvedValue([
      { name: 'Tailoring', count: 15 },
      { name: 'Baking', count: 2 },
    ]);
  });

  afterEach(() => {
    nav.reset();
  });

  it('loads the first page and shows the total result count', async () => {
    render(<CourseBrowsePage />);

    expect(await screen.findByText('Course c1')).toBeInTheDocument();
    expect(cardTitles()).toHaveLength(12);
    expect(screen.getByRole('status')).toHaveTextContent('15 results');
    expect(listMock).toHaveBeenCalledWith({
      category: undefined,
      level: undefined,
      search: undefined,
      page: 1,
      limit: 12,
    });
  });

  it('loads the page requested in the URL', async () => {
    nav.reset('page=2');
    render(<CourseBrowsePage />);

    expect(await screen.findByText('Course c13')).toBeInTheDocument();
    expect(cardTitles()).toEqual(['Course c13', 'Course c14', 'Course c15']);
    expect(listMock).toHaveBeenCalledWith(expect.objectContaining({ page: 2 }));
  });

  it('sorts globally across server pages when a non-relevance sort is selected', async () => {
    nav.reset('sort=newest');
    render(<CourseBrowsePage />);

    expect(await screen.findByText('Course c15')).toBeInTheDocument();
    expect(cardTitles()[0]).toBe('Course c15');
    expect(screen.getByRole('status')).toHaveTextContent('15 results');
    expect(listMock).toHaveBeenCalledWith(expect.objectContaining({ page: 1 }));
    expect(listMock).toHaveBeenCalledWith(expect.objectContaining({ page: 2 }));
  });

  it('filters and counts across the whole catalogue, not just the first server page', async () => {
    nav.reset('price=free&sort=popular');
    render(<CourseBrowsePage />);

    expect(await screen.findByText('Course c14')).toBeInTheDocument();
    expect(cardTitles()).toEqual(['Course c14', 'Course c1']);
    expect(screen.getByRole('status')).toHaveTextContent('2 results');
    expect(screen.getByRole('button', { name: 'Remove Free filter' })).toBeInTheDocument();
  });

  it('paginates filtered results from the full filtered catalogue', async () => {
    catalogue = Array.from({ length: 14 }, (_, index) =>
      makeCourse({
        id: `free-${index + 1}`,
        title: `Free course ${index + 1}`,
        price: 0,
        rating: 4.5,
        totalDuration: 1800,
      }),
    );
    nav.reset('price=free&page=2');

    render(<CourseBrowsePage />);

    expect(await screen.findByText('Free course 13')).toBeInTheDocument();
    expect(cardTitles()).toEqual(['Free course 13', 'Free course 14']);
    expect(screen.getByRole('status')).toHaveTextContent('14 results');
    expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('applies a sidebar filter, resets to page 1, and lets the chip remove it', async () => {
    nav.reset('page=2');
    render(<CourseBrowsePage />);
    await screen.findByText('Course c13');

    fireEvent.click(screen.getByRole('button', { name: 'Free' }));

    expect(nav.replace).toHaveBeenCalledWith('/courses?price=free', { scroll: false });
    expect(await screen.findByText('Course c14')).toBeInTheDocument();
    expect(cardTitles()).toEqual(['Course c1', 'Course c14']);
    expect(screen.getByRole('status')).toHaveTextContent('2 results');

    fireEvent.click(screen.getByRole('button', { name: 'Remove Free filter' }));

    expect(nav.replace).toHaveBeenLastCalledWith('/courses', { scroll: false });
    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('15 results');
    });
  });

  it('changes page through pagination without double-updating the URL', async () => {
    render(<CourseBrowsePage />);
    await screen.findByText('Course c1');

    fireEvent.click(screen.getByRole('button', { name: 'Go to next page' }));

    expect(await screen.findByText('Course c13')).toBeInTheDocument();
    expect(nav.replace).toHaveBeenCalledTimes(1);
    expect(nav.replace).toHaveBeenCalledWith('/courses?page=2', { scroll: false });
  });

  it('rewrites out-of-range page deep links to the last available page', async () => {
    nav.reset('page=99');
    render(<CourseBrowsePage />);

    await waitFor(() => {
      expect(nav.replace).toHaveBeenCalledWith('/courses?page=2', { scroll: false });
    });
    expect(await screen.findByText('Course c13')).toBeInTheDocument();
  });

  it('shows a retryable error state instead of an empty catalogue', async () => {
    listMock.mockRejectedValueOnce(new Error('network down'));
    render(<CourseBrowsePage />);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/could not load courses/i);

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Course c1')).toBeInTheDocument();
  });
});
