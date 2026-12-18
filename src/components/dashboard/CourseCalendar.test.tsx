import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import CourseCalendar from './CourseCalendar';
import type { Enrollment } from '@/types';

const enrollments: Enrollment[] = [
  {
    id: 'enr-1',
    studentId: 'stu-1',
    courseId: 'course-1',
    amountPaid: 0,
    txHash: null,
    status: 'ACTIVE',
    progressPercent: 10,
    completedAt: null,
    enrolledAt: '2026-06-10T09:00:00',
    course: { title: 'Tailoring 101' } as Enrollment['course'],
    lessonProgress: [
      { id: 'lp-1', enrollmentId: 'enr-1', lessonId: 'l1', watchedSecs: 60, completed: true, completedAt: '2026-06-15T10:00:00' },
    ],
  },
];

describe('CourseCalendar', () => {
  beforeEach(() => {
    // Only fake Date so user-event/fireEvent timing stays real.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 5, 15, 12, 0, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows the current month and today's activity by default', () => {
    render(<CourseCalendar enrollments={enrollments} />);

    expect(screen.getByRole('heading', { name: 'June 2026' })).toBeInTheDocument();
    expect(screen.getByText('Lesson completed', { exact: false })).toBeInTheDocument();
    expect(screen.getByText('Tailoring 101')).toBeInTheDocument();
  });

  it('marks days with activity in their accessible name', () => {
    render(<CourseCalendar enrollments={enrollments} />);

    expect(screen.getByRole('button', { name: /June 10, 2026, 1 event/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /June 15, 2026, 1 event/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /June 12, 2026$/ })).toBeInTheDocument();
  });

  it('shows the events for a selected day', () => {
    render(<CourseCalendar enrollments={enrollments} />);

    fireEvent.click(screen.getByRole('button', { name: /June 10, 2026/ }));

    expect(screen.getByRole('button', { name: /June 10, 2026/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/Enrolled/)).toBeInTheDocument();
  });

  it('shows an empty state for a day without activity', () => {
    render(<CourseCalendar enrollments={enrollments} />);

    fireEvent.click(screen.getByRole('button', { name: /June 20, 2026/ }));

    expect(screen.getByText('No learning activity on this day.')).toBeInTheDocument();
  });

  it('navigates between months', () => {
    render(<CourseCalendar enrollments={enrollments} />);

    fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
    expect(screen.getByRole('heading', { name: 'July 2026' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Previous month' }));
    fireEvent.click(screen.getByRole('button', { name: 'Previous month' }));
    expect(screen.getByRole('heading', { name: 'May 2026' })).toBeInTheDocument();
  });

  it('returns to the current month with the Today button', () => {
    render(<CourseCalendar enrollments={enrollments} />);

    fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
    fireEvent.click(screen.getByRole('button', { name: 'Today' }));

    expect(screen.getByRole('heading', { name: 'June 2026' })).toBeInTheDocument();
    const grid = screen.getByRole('heading', { name: 'June 2026' }).closest('section');
    expect(within(grid as HTMLElement).getByRole('button', { name: /June 15, 2026/ })).toHaveAttribute('aria-pressed', 'true');
  });
});
