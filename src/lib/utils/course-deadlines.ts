import { differenceInCalendarDays, format, isValid } from 'date-fns';
import type { Enrollment } from '@/types';

/**
 * Student-set target completion dates, keyed by course id. Values are local
 * calendar days in `yyyy-MM-dd` form. Stored in localStorage (like study
 * reminders) because the API does not expose course deadlines.
 */
export type CourseDeadlineMap = Record<string, string>;

export type CourseDeadlineStatus = 'completed' | 'overdue' | 'due-soon' | 'upcoming';

/** A deadline is "due soon" when it falls within this many days (inclusive). */
export const DUE_SOON_DAYS = 3;

export const COURSE_DEADLINES_STORAGE_KEY = 'sorobanlard_course_deadlines';

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const isDateKey = (value: unknown): value is string => {
  if (typeof value !== 'string' || !DATE_KEY_PATTERN.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(`${value}T00:00:00`);
  return (
    isValid(date) &&
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
};

export function loadCourseDeadlines(): CourseDeadlineMap {
  if (typeof window === 'undefined') return {};
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(COURSE_DEADLINES_STORAGE_KEY) ?? '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return Object.fromEntries(
      Object.entries(parsed as Record<string, unknown>).filter(
        (entry): entry is [string, string] => isDateKey(entry[1]),
      ),
    );
  } catch {
    return {};
  }
}

/** Sets (or clears, when `dateKey` is null) the deadline for a course and persists it. */
export function saveCourseDeadline(courseId: string, dateKey: string | null): CourseDeadlineMap {
  const next = { ...loadCourseDeadlines() };
  if (dateKey && isDateKey(dateKey)) {
    next[courseId] = dateKey;
  } else {
    delete next[courseId];
  }
  if (typeof window !== 'undefined') {
    localStorage.setItem(COURSE_DEADLINES_STORAGE_KEY, JSON.stringify(next));
  }
  return next;
}

/** Returns the deadline status of an enrollment, or null when no deadline is set. */
export function getCourseDeadlineStatus(
  enrollment: Enrollment,
  deadlines: CourseDeadlineMap,
  now: Date,
): CourseDeadlineStatus | null {
  const dateKey = deadlines[enrollment.courseId];
  if (!dateKey) return null;
  if (enrollment.status === 'COMPLETED' || enrollment.completedAt) return 'completed';

  const daysLeft = differenceInCalendarDays(new Date(`${dateKey}T00:00:00`), now);
  if (daysLeft < 0) return 'overdue';
  if (daysLeft <= DUE_SOON_DAYS) return 'due-soon';
  return 'upcoming';
}

/** Enrollments that are overdue or due soon and still need the student's attention. */
export function getCourseDeadlineReminders(
  enrollments: Enrollment[],
  deadlines: CourseDeadlineMap,
  now: Date,
): Enrollment[] {
  return enrollments.filter((enrollment) => {
    const status = getCourseDeadlineStatus(enrollment, deadlines, now);
    return status === 'overdue' || status === 'due-soon';
  });
}

/** Formats a `yyyy-MM-dd` deadline key for display, e.g. "Mar 3, 2027". */
export function formatDeadlineKey(dateKey: string): string {
  return format(new Date(`${dateKey}T00:00:00`), 'MMM d, yyyy');
}
