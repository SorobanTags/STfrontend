import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  COURSE_DEADLINES_STORAGE_KEY,
  getCourseDeadlineReminders,
  getCourseDeadlineStatus,
  loadCourseDeadlines,
  saveCourseDeadline,
} from './course-deadlines';
import type { Enrollment } from '@/types';

const makeEnrollment = (overrides: Partial<Enrollment> = {}): Enrollment => ({
  id: 'enr-1',
  studentId: 'stu-1',
  courseId: 'course-1',
  amountPaid: 0,
  txHash: null,
  status: 'ACTIVE',
  progressPercent: 0,
  completedAt: null,
  enrolledAt: '2026-06-10T09:00:00',
  course: { title: 'Tailoring 101' } as Enrollment['course'],
  lessonProgress: [],
  ...overrides,
});

const now = new Date(2026, 5, 15, 12, 0, 0);

describe('course deadlines storage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('returns an empty map when nothing is stored or the stored value is corrupt', () => {
    expect(loadCourseDeadlines()).toEqual({});

    localStorage.setItem(COURSE_DEADLINES_STORAGE_KEY, '{not json');
    expect(loadCourseDeadlines()).toEqual({});

    localStorage.setItem(COURSE_DEADLINES_STORAGE_KEY, '["course-1"]');
    expect(loadCourseDeadlines()).toEqual({});
  });

  it('drops entries that are not yyyy-MM-dd dates', () => {
    localStorage.setItem(
      COURSE_DEADLINES_STORAGE_KEY,
      JSON.stringify({ 'course-1': '2026-07-01', 'course-2': 'soon', 'course-3': 42 }),
    );
    expect(loadCourseDeadlines()).toEqual({ 'course-1': '2026-07-01' });
  });

  it('saves a deadline and clears it when given null', () => {
    saveCourseDeadline('course-1', '2026-07-01');
    expect(loadCourseDeadlines()).toEqual({ 'course-1': '2026-07-01' });

    const next = saveCourseDeadline('course-1', null);
    expect(next).toEqual({});
    expect(loadCourseDeadlines()).toEqual({});
  });

  it('ignores invalid date keys when saving', () => {
    saveCourseDeadline('course-1', '2026-02-31');
    expect(loadCourseDeadlines()).toEqual({});
  });
});

describe('getCourseDeadlineStatus', () => {
  it('returns null when no deadline is set', () => {
    expect(getCourseDeadlineStatus(makeEnrollment(), {}, now)).toBeNull();
  });

  it('reports overdue when the deadline day has passed', () => {
    const status = getCourseDeadlineStatus(makeEnrollment(), { 'course-1': '2026-06-14' }, now);
    expect(status).toBe('overdue');
  });

  it('reports due-soon within the reminder window, including the deadline day itself', () => {
    expect(getCourseDeadlineStatus(makeEnrollment(), { 'course-1': '2026-06-15' }, now)).toBe('due-soon');
    expect(getCourseDeadlineStatus(makeEnrollment(), { 'course-1': '2026-06-18' }, now)).toBe('due-soon');
  });

  it('reports upcoming when the deadline is further away than the reminder window', () => {
    expect(getCourseDeadlineStatus(makeEnrollment(), { 'course-1': '2026-06-19' }, now)).toBe('upcoming');
  });

  it('reports completed for finished enrollments regardless of the date', () => {
    const deadlines = { 'course-1': '2026-06-01' };
    expect(getCourseDeadlineStatus(makeEnrollment({ status: 'COMPLETED' }), deadlines, now)).toBe('completed');
    expect(
      getCourseDeadlineStatus(makeEnrollment({ completedAt: '2026-06-14T10:00:00' }), deadlines, now),
    ).toBe('completed');
  });
});

describe('getCourseDeadlineReminders', () => {
  it('returns only active enrollments that are overdue or due soon', () => {
    const overdue = makeEnrollment({ id: 'enr-1', courseId: 'course-1' });
    const dueSoon = makeEnrollment({ id: 'enr-2', courseId: 'course-2' });
    const upcoming = makeEnrollment({ id: 'enr-3', courseId: 'course-3' });
    const unset = makeEnrollment({ id: 'enr-4', courseId: 'course-4' });

    const reminders = getCourseDeadlineReminders(
      [overdue, dueSoon, upcoming, unset],
      {
        'course-1': '2026-06-10',
        'course-2': '2026-06-17',
        'course-3': '2026-08-01',
      },
      now,
    );

    expect(reminders.map((e) => e.id)).toEqual(['enr-1', 'enr-2']);
  });
});
