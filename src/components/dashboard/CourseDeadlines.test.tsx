import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import CourseDeadlines from './CourseDeadlines';
import { ToastProvider } from '@/components/ui/ToastProvider';
import { COURSE_DEADLINES_STORAGE_KEY } from '@/lib/utils/course-deadlines';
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
    lessonProgress: [],
  },
  {
    id: 'enr-2',
    studentId: 'stu-1',
    courseId: 'course-2',
    amountPaid: 0,
    txHash: null,
    status: 'ACTIVE',
    progressPercent: 0,
    completedAt: null,
    enrolledAt: '2026-06-10T09:00:00',
    course: { title: 'Soroban Basics' } as Enrollment['course'],
    lessonProgress: [],
  },
];

const renderWithToasts = () =>
  render(
    <ToastProvider>
      <CourseDeadlines enrollments={enrollments} />
    </ToastProvider>,
  );

describe('CourseDeadlines', () => {
  beforeEach(() => {
    localStorage.clear();
    // Only fake Date so user-event/fireEvent timing stays real.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 5, 15, 12, 0, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('lists active courses with a date input for each and no status until a deadline is set', () => {
    renderWithToasts();

    expect(screen.getByRole('heading', { name: 'Course deadlines' })).toBeInTheDocument();
    expect(screen.getByLabelText('Tailoring 101')).toHaveValue('');
    expect(screen.getByLabelText('Soroban Basics')).toHaveValue('');
    expect(screen.queryByText('Overdue', { exact: false })).not.toBeInTheDocument();
  });

  it('saves a chosen deadline and shows its status', () => {
    renderWithToasts();

    fireEvent.change(screen.getByLabelText('Tailoring 101'), { target: { value: '2026-07-01' } });

    expect(screen.getByLabelText('Tailoring 101')).toHaveValue('2026-07-01');
    expect(screen.getByText('On track · Jul 1, 2026')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(COURSE_DEADLINES_STORAGE_KEY) ?? '{}')).toEqual({
      'course-1': '2026-07-01',
    });
  });

  it('clears a deadline when the clear button is pressed', () => {
    localStorage.setItem(COURSE_DEADLINES_STORAGE_KEY, JSON.stringify({ 'course-1': '2026-07-01' }));
    renderWithToasts();

    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));

    expect(screen.getByLabelText('Tailoring 101')).toHaveValue('');
    expect(JSON.parse(localStorage.getItem(COURSE_DEADLINES_STORAGE_KEY) ?? '{}')).toEqual({});
  });

  it('shows a reminder toast on load when a course is overdue', () => {
    localStorage.setItem(COURSE_DEADLINES_STORAGE_KEY, JSON.stringify({ 'course-2': '2026-06-01' }));
    renderWithToasts();

    expect(screen.getByText('1 course is past the target date.')).toBeInTheDocument();
    expect(screen.getByText('Overdue · Jun 1, 2026')).toBeInTheDocument();
  });

  it('does not show a reminder when every deadline is comfortably in the future', () => {
    localStorage.setItem(COURSE_DEADLINES_STORAGE_KEY, JSON.stringify({ 'course-1': '2026-09-01' }));
    renderWithToasts();

    expect(screen.queryByText(/past the target date|due within/)).not.toBeInTheDocument();
  });
});
