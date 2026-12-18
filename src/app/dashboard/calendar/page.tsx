'use client';

import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import CourseCalendar from '@/components/dashboard/CourseCalendar';
import CourseDeadlines from '@/components/dashboard/CourseDeadlines';
import { enrollmentsApi } from '@/lib/api/services';
import type { Enrollment } from '@/types';

export default function CalendarPage() {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    enrollmentsApi.getMy(1, 100)
      .then((response) => setEnrollments(response.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="mb-6">
        <h1 className="section-heading">Course Calendar</h1>
        <p className="text-sm text-ink-500 mt-0.5">See when you enrolled and when you completed lessons.</p>
      </div>
      {loading ? (
        <div className="flex justify-center py-16" aria-label="Loading calendar">
          <Loader2 className="w-6 h-6 text-saffron-500 animate-spin" />
        </div>
      ) : (
        <>
          <CourseCalendar enrollments={enrollments} />
          <div className="mt-6">
            <CourseDeadlines enrollments={enrollments} />
          </div>
        </>
      )}
    </div>
  );
}
