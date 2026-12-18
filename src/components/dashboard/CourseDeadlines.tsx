'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AlarmClock } from 'lucide-react';
import { useToast } from '@/lib/hooks/use-toast';
import {
  DUE_SOON_DAYS,
  formatDeadlineKey,
  getCourseDeadlineReminders,
  getCourseDeadlineStatus,
  loadCourseDeadlines,
  saveCourseDeadline,
  type CourseDeadlineMap,
  type CourseDeadlineStatus,
} from '@/lib/utils/course-deadlines';
import { cn } from '@/lib/utils';
import type { Enrollment } from '@/types';

const STATUS_LABEL: Record<CourseDeadlineStatus, string> = {
  completed: 'Completed',
  overdue: 'Overdue',
  'due-soon': 'Due soon',
  upcoming: 'On track',
};

const STATUS_CLASS: Record<CourseDeadlineStatus, string> = {
  completed: 'bg-emerald-50 text-emerald-700',
  overdue: 'bg-red-50 text-red-700',
  'due-soon': 'bg-amber-50 text-amber-800',
  upcoming: 'bg-ink-100 text-ink-600',
};

export default function CourseDeadlines({ enrollments }: { enrollments: Enrollment[] }) {
  const toast = useToast();
  const [deadlines, setDeadlines] = useState<CourseDeadlineMap>({});
  const [hydrated, setHydrated] = useState(false);
  const remindedRef = useRef(false);

  useEffect(() => {
    setDeadlines(loadCourseDeadlines());
    setHydrated(true);
  }, []);

  const activeEnrollments = useMemo(
    () => enrollments.filter((enrollment) => enrollment.status === 'ACTIVE'),
    [enrollments],
  );
  const now = new Date();

  // Remind the student once per page visit about overdue or due-soon courses.
  useEffect(() => {
    if (!hydrated || remindedRef.current) return;
    const reminderTime = new Date();
    const reminders = getCourseDeadlineReminders(activeEnrollments, deadlines, reminderTime);
    if (reminders.length === 0) return;
    remindedRef.current = true;
    const overdueCount = reminders.filter(
      (enrollment) => getCourseDeadlineStatus(enrollment, deadlines, reminderTime) === 'overdue',
    ).length;
    toast.warning({
      title: 'Course deadlines',
      description: overdueCount > 0
        ? `${overdueCount} course${overdueCount === 1 ? ' is' : 's are'} past the target date.`
        : `${reminders.length} course${reminders.length === 1 ? ' is' : 's are'} due within ${DUE_SOON_DAYS} days.`,
      duration: 8000,
    });
  }, [hydrated, activeEnrollments, deadlines, toast]);

  const handleChange = (courseId: string, dateKey: string | null) => {
    setDeadlines(saveCourseDeadline(courseId, dateKey));
  };

  return (
    <section className="card p-4" aria-labelledby="course-deadlines-heading">
      <div className="flex items-center gap-2 mb-3">
        <AlarmClock className="w-4 h-4 text-saffron-600" aria-hidden="true" />
        <h2 id="course-deadlines-heading" className="font-display text-lg font-semibold text-ink-900">
          Course deadlines
        </h2>
      </div>
      <p className="text-xs text-ink-500 mb-4">
        Set a target completion date for each active course. You&apos;ll be reminded when it is {DUE_SOON_DAYS} days away or has passed.
      </p>

      {!hydrated ? null : activeEnrollments.length === 0 ? (
        <p className="text-sm text-ink-400">No active courses to set deadlines for.</p>
      ) : (
        <ul className="divide-y divide-ink-100">
          {activeEnrollments.map((enrollment) => {
            const title = enrollment.course?.title ?? 'Untitled course';
            const dateKey = deadlines[enrollment.courseId] ?? '';
            const status = getCourseDeadlineStatus(enrollment, deadlines, now);
            const inputId = `deadline-${enrollment.courseId}`;
            return (
              <li key={enrollment.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <label htmlFor={inputId} className="block text-sm text-ink-800 truncate">
                    {title}
                  </label>
                  {status && (
                    <span className={cn('mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium', STATUS_CLASS[status])}>
                      {STATUS_LABEL[status]} · {formatDeadlineKey(dateKey)}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    id={inputId}
                    type="date"
                    value={dateKey}
                    onChange={(event) => handleChange(enrollment.courseId, event.target.value || null)}
                    className="input w-auto"
                  />
                  {dateKey && (
                    <button
                      type="button"
                      onClick={() => handleChange(enrollment.courseId, null)}
                      className="px-3 py-2 text-xs font-medium rounded-lg border border-ink-200 hover:bg-ink-50"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
