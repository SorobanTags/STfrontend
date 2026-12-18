import { describe, expect, it } from 'vitest';
import { buildCalendarEvents, groupEventsByDay } from './course-calendar';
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

describe('buildCalendarEvents', () => {
  it('returns an enrolled event for each enrollment', () => {
    const events = buildCalendarEvents([makeEnrollment()]);

    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      type: 'enrolled',
      dateKey: '2026-06-10',
      courseId: 'course-1',
      courseTitle: 'Tailoring 101',
    });
  });

  it('adds an event for each completed lesson and ignores incomplete ones', () => {
    const events = buildCalendarEvents([
      makeEnrollment({
        lessonProgress: [
          { id: 'lp-1', enrollmentId: 'enr-1', lessonId: 'l1', watchedSecs: 60, completed: true, completedAt: '2026-06-12T14:30:00' },
          { id: 'lp-2', enrollmentId: 'enr-1', lessonId: 'l2', watchedSecs: 10, completed: false, completedAt: null },
          { id: 'lp-3', enrollmentId: 'enr-1', lessonId: 'l3', watchedSecs: 5, completed: true, completedAt: 'not-a-date' },
        ],
      }),
    ]);

    expect(events.map((event) => [event.type, event.dateKey])).toEqual([
      ['enrolled', '2026-06-10'],
      ['lesson', '2026-06-12'],
    ]);
  });

  it('sorts events oldest first across enrollments', () => {
    const events = buildCalendarEvents([
      makeEnrollment({ id: 'enr-b', courseId: 'course-b', enrolledAt: '2026-07-01T08:00:00' }),
      makeEnrollment({ id: 'enr-a', courseId: 'course-a', enrolledAt: '2026-05-01T08:00:00' }),
    ]);

    expect(events.map((event) => event.courseId)).toEqual(['course-a', 'course-b']);
  });

  it('skips enrollments with an invalid enrolledAt date', () => {
    expect(buildCalendarEvents([makeEnrollment({ enrolledAt: 'garbage' })])).toEqual([]);
  });

  it('falls back to a placeholder title when the course is missing', () => {
    const events = buildCalendarEvents([makeEnrollment({ course: undefined as unknown as Enrollment['course'] })]);

    expect(events[0].courseTitle).toBe('Untitled course');
  });
});

describe('groupEventsByDay', () => {
  it('groups events under their local day key', () => {
    const grouped = groupEventsByDay(buildCalendarEvents([
      makeEnrollment(),
      makeEnrollment({ id: 'enr-2', courseId: 'course-2', enrolledAt: '2026-06-10T18:00:00' }),
    ]));

    expect(grouped.get('2026-06-10')).toHaveLength(2);
    expect(grouped.has('2026-06-11')).toBe(false);
  });
});
