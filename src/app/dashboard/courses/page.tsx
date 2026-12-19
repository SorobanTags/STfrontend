'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, Plus, Search } from 'lucide-react';
import { enrollmentsApi } from '@/lib/api/services';
import { CourseCard } from '@/components/courses/CourseCard';
import { CourseCardSkeleton } from '@/components/skeletons';
import type { Enrollment } from '@/types';
import { useAuthStore } from '@/lib/hooks/use-auth-store';

type CompletionFilter = 'all' | 'in-progress' | 'completed' | 'not-started';

export default function DashboardCoursesPage() {
  const { user }       = useAuthStore();
  const isInstructor   = user?.role === 'INSTRUCTOR' || user?.role === 'ADMIN';

  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [search,      setSearch]      = useState('');
  const [status,      setStatus]      = useState<CompletionFilter>('all');

  useEffect(() => {
    if (isInstructor) { setLoading(false); return; }
    enrollmentsApi
      .getMy()
      .then((r) => setEnrollments(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [isInstructor]);

  const filtered = enrollments.filter((e) => {
    const matchesSearch = e.course?.title?.toLowerCase().includes(search.toLowerCase());
    if (!matchesSearch) return false;
    const percent = e.status === 'COMPLETED' ? 100 : e.progressPercent ?? 0;
    if (status === 'completed') return percent >= 100;
    if (status === 'in-progress') return percent > 0 && percent < 100;
    if (status === 'not-started') return percent === 0;
    return true;
  });

  // ── Instructor redirect view ────────────────────────────────────
  if (isInstructor) {
    return (
      <div>
        <div className="flex items-center justify-between mb-6">
          <h1 className="section-heading">My Courses</h1>
          <Link href="/dashboard/courses/create" className="btn-primary">
            <Plus className="w-4 h-4" />
            New course
          </Link>
        </div>
        <div className="card p-8 text-center">
          <BookOpen className="w-10 h-10 text-saffron-300 mx-auto mb-3" />
          <p className="text-sm font-medium text-ink-700">Go to your instructor dashboard</p>
          <Link href="/dashboard/instructor" className="btn-primary mt-4 inline-flex">
            View dashboard
          </Link>
        </div>
      </div>
    );
  }

  // ── Student view ────────────────────────────────────────────────
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="section-heading">My Learning</h1>
          {!loading && (
            <p className="text-sm text-ink-500 mt-0.5">
              {enrollments.length} course{enrollments.length !== 1 ? 's' : ''} enrolled
            </p>
          )}
        </div>
        <Link href="/" className="btn-secondary">
          Browse more courses
        </Link>
      </div>

      {/* Search + completion filter */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-5">
        <div className="relative max-w-xs w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400" />
          <input
            type="text"
            placeholder="Search my courses…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-9"
            disabled={loading}
          />
        </div>
        <div>
          <label className="sr-only" htmlFor="completion-filter">
            Filter by completion status
          </label>
          <select
            id="completion-filter"
            value={status}
            onChange={(e) => setStatus(e.target.value as CompletionFilter)}
            className="input text-sm py-2"
            disabled={loading}
          >
            <option value="all">All courses</option>
            <option value="in-progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="not-started">Not Started</option>
          </select>
        </div>
      </div>

      {/* Loading state — CourseCardSkeleton grid */}
      {loading ? (
        <div className="course-grid" aria-live="polite" aria-label="Loading enrolled courses">
          {[1, 2, 3].map((i) => (
            <CourseCardSkeleton key={i} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-12 text-center">
          <BookOpen className="w-10 h-10 text-saffron-200 mx-auto mb-3" />
          <p className="text-sm font-medium text-ink-700">
            {search || status !== 'all' ? 'No matching courses' : 'No courses yet'}
          </p>
          <p className="text-xs text-ink-400 mt-1">
            {search || status !== 'all'
              ? 'Try a different search term or filter.'
              : 'Browse the course catalogue and start learning today.'}
          </p>
          {!search && status === 'all' && (
            <Link href="/" className="btn-primary mt-4 inline-flex">
              Browse courses
            </Link>
          )}
        </div>
      ) : (
        <div className="course-grid">
          {filtered.map((e) => (
            <CourseCard
              key={e.id}
              course={e.course}
              href={`/dashboard/courses/${e.courseId}/learn`}
              showProgress={e.progressPercent}
            />
          ))}
        </div>
      )}
    </div>
  );
}
