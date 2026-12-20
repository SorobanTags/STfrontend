import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { courseGet, enrollmentGet, routerReplace, searchParamsRef } = vi.hoisted(() => ({
  courseGet: vi.fn(),
  enrollmentGet: vi.fn(),
  routerReplace: vi.fn(),
  searchParamsRef: { value: new URLSearchParams() },
}));

vi.mock('next/navigation', () => ({
  useParams: () => ({ id: 'c1' }),
  useSearchParams: () => searchParamsRef.value,
  usePathname: () => '/dashboard/courses/c1/learn',
  useRouter: () => ({ replace: routerReplace, push: vi.fn() }),
}));
vi.mock('@/lib/api/services', () => ({
  coursesApi: { get: courseGet },
  enrollmentsApi: { get: enrollmentGet },
  lessonsApi: { markComplete: vi.fn() },
}));
// The real player is client-only and heavy; a stub that forwards the ref to a
// <video> element is enough to check that the notes panel gets the video.
vi.mock('@/components/learn/VideoPlayer', () => ({
  VideoPlayer: React.forwardRef<HTMLVideoElement, Record<string, unknown>>(
    function VideoPlayerStub(_props, ref) {
      return (
        <video ref={ref} data-testid="video">
          <track kind="captions" src="data:text/vtt,WEBVTT" />
        </video>
      );
    },
  ),
}));
vi.mock('@/components/learn/CourseCompletionModal', () => ({ default: () => null }));
vi.mock('@/components/learn/AutoplayCountdown', () => ({ AutoplayCountdown: () => null }));
vi.mock('@/components/learn/QuizComponent', () => ({ QuizComponent: () => null }));

import LearnPage from '../page';

const LESSON_1 = {
  id: 'l1',
  moduleId: 'm1',
  title: 'Lesson 1',
  description: 'Start here.',
  type: 'VIDEO',
  videoUrl: 'https://cdn.example.test/l1.mp4',
  videoDuration: 60,
  content: null,
  resourceUrl: null,
  position: 0,
  isFree: true,
  resources: [
    {
      id: 'r1',
      title: 'Cheat sheet',
      url: 'https://cdn.example.test/cheat-sheet.pdf',
    },
  ],
};

const LESSON_2 = {
  ...LESSON_1,
  id: 'l2',
  title: 'Lesson 2',
  videoUrl: 'https://cdn.example.test/l2.mp4',
  resources: [],
};

const COURSE = {
  id: 'c1',
  title: 'Soroban Basics',
  modules: [
    {
      id: 'm1',
      courseId: 'c1',
      title: 'Module 1',
      position: 0,
      lessons: [LESSON_1, LESSON_2],
    },
  ],
};

const TWO_MODULE_COURSE = {
  ...COURSE,
  modules: [
    { ...COURSE.modules[0], lessons: [LESSON_1] },
    {
      id: 'm2',
      courseId: 'c1',
      title: 'Module 2',
      position: 1,
      lessons: [{ ...LESSON_2, moduleId: 'm2' }],
    },
  ],
};

const ENROLLMENT = { id: 'e1', lessonProgress: [] };

describe('Learn page sidebar', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    searchParamsRef.value = new URLSearchParams();
    courseGet.mockResolvedValue(COURSE);
    enrollmentGet.mockResolvedValue(ENROLLMENT);
  });

  it('saves a note against the active lesson from the Notes tab', async () => {
    const user = userEvent.setup();
    render(<LearnPage />);

    await screen.findByRole('heading', { name: 'Lesson 1' });
    await user.click(screen.getByRole('tab', { name: 'Notes' }));

    fireEvent.change(screen.getByPlaceholderText(/Write a note/), {
      target: { value: 'Remember the storage model' },
    });
    await user.click(screen.getByRole('button', { name: /Save note/ }));

    await waitFor(() => {
      const stored = JSON.parse(localStorage.getItem('sorobanlard_notes_c1_l1') ?? '[]');
      expect(stored).toHaveLength(1);
      expect(stored[0].text).toBe('Remember the storage model');
    });
  });

  it('exposes WAI-ARIA tab semantics and supports arrow, Home and End navigation', async () => {
    render(<LearnPage />);
    await screen.findByRole('heading', { name: 'Lesson 1' });

    const lessonsTab = screen.getByRole('tab', { name: 'Lessons' });
    const resourcesTab = screen.getByRole('tab', { name: 'Resources' });
    const notesTab = screen.getByRole('tab', { name: 'Notes' });
    const qaTab = screen.getByRole('tab', { name: 'Q&A' });

    expect(screen.getAllByRole('tab')).toHaveLength(4);
    expect(lessonsTab).toHaveAttribute('aria-selected', 'true');
    expect(lessonsTab).toHaveAttribute('tabindex', '0');
    expect(resourcesTab).toHaveAttribute('aria-selected', 'false');
    expect(resourcesTab).toHaveAttribute('tabindex', '-1');
    expect(screen.getByRole('tabpanel')).toHaveAttribute(
      'aria-labelledby',
      lessonsTab.getAttribute('id'),
    );

    lessonsTab.focus();
    fireEvent.keyDown(lessonsTab, { key: 'ArrowRight' });

    expect(resourcesTab).toHaveAttribute('aria-selected', 'true');
    expect(resourcesTab).toHaveFocus();
    expect(lessonsTab).toHaveAttribute('aria-selected', 'false');
    expect(screen.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', resourcesTab.id);

    fireEvent.keyDown(resourcesTab, { key: 'End' });
    expect(qaTab).toHaveAttribute('aria-selected', 'true');
    expect(qaTab).toHaveFocus();

    fireEvent.keyDown(qaTab, { key: 'Home' });
    expect(lessonsTab).toHaveAttribute('aria-selected', 'true');
    expect(lessonsTab).toHaveFocus();

    await userEvent.setup().click(notesTab);
    expect(notesTab).toHaveAttribute('aria-selected', 'true');
  });

  it('shows active lesson resources in the Resources tab', async () => {
    const user = userEvent.setup();
    render(<LearnPage />);
    await screen.findByRole('heading', { name: 'Lesson 1' });

    await user.click(screen.getByRole('tab', { name: 'Resources' }));

    const panel = screen.getByRole('tabpanel');
    const link = within(panel).getByRole('link', { name: /Cheat sheet/ });
    expect(link).toHaveAttribute('href', 'https://cdn.example.test/cheat-sheet.pdf');
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('renders the Q&A tab and accepts a question for the active lesson', async () => {
    const user = userEvent.setup();
    render(<LearnPage />);
    await screen.findByRole('heading', { name: 'Lesson 1' });

    await user.click(screen.getByRole('tab', { name: 'Q&A' }));

    expect(screen.getByRole('heading', { name: 'Questions & Answers' })).toBeInTheDocument();
    expect(screen.getByText(/Ask about/)).toHaveTextContent('Lesson 1');

    await user.type(screen.getByLabelText('Title'), 'How does storage work?');
    await user.type(screen.getByLabelText('Details'), 'I want to understand persistent storage on Soroban.');
    await user.click(screen.getByRole('button', { name: /post question/i }));

    expect(await screen.findByText('How does storage work?')).toBeInTheDocument();
  });

  it('reports progress and navigates lessons through the URL', async () => {
    enrollmentGet.mockResolvedValueOnce({
      id: 'e1',
      lessonProgress: [
        {
          id: 'p1',
          enrollmentId: 'e1',
          lessonId: 'l1',
          completed: true,
          watchedSecs: 60,
          completedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
    });
    const user = userEvent.setup();
    render(<LearnPage />);

    await screen.findByRole('heading', { name: 'Lesson 2' });
    const progressbar = screen.getByRole('progressbar', { name: 'Course progress' });
    expect(progressbar).toHaveAttribute('aria-valuenow', '50');
    expect(progressbar).toHaveAttribute('aria-valuetext', '50% complete');

    await user.click(screen.getByRole('button', { name: /Lesson 1/ }));

    expect(routerReplace).toHaveBeenCalledWith(
      '/dashboard/courses/c1/learn?lesson=l1',
      { scroll: false },
    );
    expect(await screen.findByRole('heading', { name: 'Lesson 1' })).toBeInTheDocument();
  });

  it('opens the module containing a lesson deep-linked in the URL', async () => {
    courseGet.mockResolvedValueOnce(TWO_MODULE_COURSE);
    searchParamsRef.value = new URLSearchParams('lesson=l2');

    render(<LearnPage />);

    expect(await screen.findByRole('heading', { name: 'Lesson 2' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Module 1' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(screen.getByRole('button', { name: 'Module 2' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });
});
