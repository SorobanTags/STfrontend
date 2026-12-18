'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import { CalendarDays, ChevronLeft, ChevronRight, GraduationCap, CheckCircle2 } from 'lucide-react';
import { buildCalendarEvents, groupEventsByDay, type CalendarEvent } from '@/lib/utils/course-calendar';
import { cn } from '@/lib/utils';
import type { Enrollment } from '@/types';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const dayKey = (date: Date) => format(date, 'yyyy-MM-dd');

export default function CourseCalendar({ enrollments }: { enrollments: Enrollment[] }) {
  const [visibleMonth, setVisibleMonth] = useState(() => startOfMonth(new Date()));
  const [selectedKey, setSelectedKey] = useState(() => dayKey(new Date()));

  const eventsByDay = useMemo(
    () => groupEventsByDay(buildCalendarEvents(enrollments)),
    [enrollments],
  );

  const days = useMemo(
    () => eachDayOfInterval({
      start: startOfWeek(visibleMonth),
      end: endOfWeek(endOfMonth(visibleMonth)),
    }),
    [visibleMonth],
  );

  const selectedEvents: CalendarEvent[] = eventsByDay.get(selectedKey) ?? [];
  const selectedDate = new Date(`${selectedKey}T00:00:00`);

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
      <section className="card p-4" aria-labelledby="course-calendar-heading">
        <div className="flex items-center justify-between mb-4">
          <h2 id="course-calendar-heading" className="font-display text-lg font-semibold text-ink-900" aria-live="polite">
            {format(visibleMonth, 'MMMM yyyy')}
          </h2>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setVisibleMonth((month) => subMonths(month, 1))}
              className="p-2 rounded-lg border border-ink-200 hover:bg-ink-50"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const today = new Date();
                setVisibleMonth(startOfMonth(today));
                setSelectedKey(dayKey(today));
              }}
              className="px-3 py-2 text-xs font-medium rounded-lg border border-ink-200 hover:bg-ink-50"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setVisibleMonth((month) => addMonths(month, 1))}
              className="p-2 rounded-lg border border-ink-200 hover:bg-ink-50"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-ink-500 mb-1" aria-hidden="true">
          {WEEKDAYS.map((weekday) => <div key={weekday}>{weekday}</div>)}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {days.map((day) => {
            const key = dayKey(day);
            const count = eventsByDay.get(key)?.length ?? 0;
            const inMonth = isSameMonth(day, visibleMonth);
            const selected = key === selectedKey;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedKey(key)}
                aria-pressed={selected}
                aria-label={`${format(day, 'EEEE, MMMM d, yyyy')}${count ? `, ${count} event${count === 1 ? '' : 's'}` : ''}`}
                className={cn(
                  'relative aspect-square rounded-lg text-sm flex flex-col items-center justify-center transition-colors',
                  inMonth ? 'text-ink-800' : 'text-ink-300',
                  selected ? 'bg-saffron-100 ring-2 ring-saffron-500 font-semibold' : 'hover:bg-ink-50',
                  isSameDay(day, new Date()) && !selected && 'font-semibold text-saffron-700',
                )}
              >
                {format(day, 'd')}
                {count > 0 && (
                  <span className="mt-0.5 flex gap-0.5" aria-hidden="true">
                    {Array.from({ length: Math.min(count, 3) }).map((_, index) => (
                      <span key={index} className="w-1 h-1 rounded-full bg-saffron-500" />
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      <aside className="card p-4" aria-labelledby="course-calendar-day-heading">
        <h3 id="course-calendar-day-heading" className="text-sm font-semibold text-ink-900">
          {format(selectedDate, 'EEEE, MMM d')}
        </h3>
        {selectedEvents.length === 0 ? (
          <p className="text-xs text-ink-400 mt-2">No learning activity on this day.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {selectedEvents.map((event) => {
              const Icon = event.type === 'enrolled' ? GraduationCap : CheckCircle2;
              return (
                <li key={event.id}>
                  <Link
                    href={`/dashboard/courses/${event.courseId}/learn`}
                    className="flex gap-2 p-2 rounded-lg hover:bg-ink-50"
                  >
                    <Icon className="w-4 h-4 mt-0.5 flex-shrink-0 text-saffron-600" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block text-xs text-ink-500">
                        {event.type === 'enrolled' ? 'Enrolled' : 'Lesson completed'} · {format(event.date, 'p')}
                      </span>
                      <span className="block text-sm text-ink-800 truncate">{event.courseTitle}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-4 flex items-center gap-1 text-xs text-ink-400">
          <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
          Shows enrollments and completed lessons.
        </p>
      </aside>
    </div>
  );
}
