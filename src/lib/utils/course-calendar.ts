import { format, isValid } from 'date-fns';
import type { Enrollment } from '@/types';

export type CalendarEventType = 'enrolled' | 'lesson';

export interface CalendarEvent {
  id: string;
  type: CalendarEventType;
  /** Local calendar day in `yyyy-MM-dd` form. */
  dateKey: string;
  date: Date;
  courseId: string;
  courseTitle: string;
}

const toValidDate = (iso: string | null | undefined): Date | null => {
  if (!iso) return null;
  const date = new Date(iso);
  return isValid(date) ? date : null;
};

/**
 * Flattens enrollments into dated learning events: one `enrolled` event per
 * enrollment and one `lesson` event per completed lesson. Events are sorted
 * oldest first.
 */
export function buildCalendarEvents(enrollments: Enrollment[]): CalendarEvent[] {
  const events: CalendarEvent[] = [];

  for (const enrollment of enrollments) {
    const courseId = enrollment.courseId;
    const courseTitle = enrollment.course?.title ?? 'Untitled course';

    const enrolledAt = toValidDate(enrollment.enrolledAt);
    if (enrolledAt) {
      events.push({
        id: `enrolled-${enrollment.id}`,
        type: 'enrolled',
        dateKey: format(enrolledAt, 'yyyy-MM-dd'),
        date: enrolledAt,
        courseId,
        courseTitle,
      });
    }

    for (const progress of enrollment.lessonProgress ?? []) {
      const completedAt = toValidDate(progress.completedAt);
      if (!progress.completed || !completedAt) continue;
      events.push({
        id: `lesson-${progress.id}`,
        type: 'lesson',
        dateKey: format(completedAt, 'yyyy-MM-dd'),
        date: completedAt,
        courseId,
        courseTitle,
      });
    }
  }

  return events.sort((a, b) => a.date.getTime() - b.date.getTime());
}

/** Groups events by their local `yyyy-MM-dd` key. */
export function groupEventsByDay(events: CalendarEvent[]): Map<string, CalendarEvent[]> {
  const grouped = new Map<string, CalendarEvent[]>();
  for (const event of events) {
    const bucket = grouped.get(event.dateKey);
    if (bucket) bucket.push(event);
    else grouped.set(event.dateKey, [event]);
  }
  return grouped;
}
