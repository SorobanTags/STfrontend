'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { QuickStats } from '@/components/dashboard/QuickStats';
import { ContinueLearning } from '@/components/dashboard/ContinueLearning';
import { OnboardingModal } from '@/components/dashboard/OnboardingModal';
import { DifficultyQuiz } from '@/components/dashboard/DifficultyQuiz';
import { StreakTracker } from '@/components/dashboard/StreakTracker';
import { DashboardTour } from '@/components/dashboard/DashboardTour';
import {
  QuickStatsSkeleton,
  ContinueLearningSkeletonList,
  CourseGridSkeleton,
} from '@/components/skeletons';
import { enrollmentsApi, coursesApi, usersApi } from '@/lib/api/services';
import {
  clearDifficultyLevel,
  loadDifficultyLevel,
  type DifficultyLevel,
} from '@/lib/difficulty-quiz';
import { useAuthStore } from '@/lib/hooks/use-auth-store';
import { recommendCourses } from '@/lib/recommendations';
import type { Course } from '@/types';
import Link from 'next/link';

function QuickStatsSection() {
  const [stats, setStats] = useState<Array<{ id: string; label: string; value: string | number }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    enrollmentsApi
      .getMy(1, 20)
      .then((res) => {
        const enrollments = res.data;
        setStats([
          { id: 'courses', label: 'Courses', value: enrollments.length },
          { id: 'completed', label: 'Completed', value: enrollments.filter((e) => e.status === 'COMPLETED').length },
          { id: 'certificates', label: 'Certificates', value: enrollments.filter((e) => e.progressPercent === 100).length },
        ]);
      })
      .catch(() => {
        setStats([
          { id: 'courses', label: 'Courses', value: 0 },
          { id: 'completed', label: 'Completed', value: 0 },
          { id: 'certificates', label: 'Certificates', value: 0 },
        ]);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <QuickStatsSkeleton />;
  }

  return <QuickStats stats={stats} />;
}

function ContinueLearningSection() {
  const [items, setItems] = useState<Array<{ id: string; title: string; progress: number; href: string }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    enrollmentsApi
      .getMy(1, 20)
      .then((res) => {
        const inProgress = res.data
          .filter((e) => e.progressPercent < 100)
          .slice(0, 4)
          .map((e) => ({
            id: e.courseId,
            title: e.course?.title ?? 'Untitled',
            progress: e.progressPercent,
            href: `/dashboard/courses/${e.courseId}/learn`,
          }));
        setItems(inProgress);
      })
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <ContinueLearningSkeletonList count={2} />;
  }

  return <ContinueLearning items={items} />;
}

function CourseGridSection() {
  // `undefined` until the stored level has been read on the client.
  const [level, setLevel] = useState<DifficultyLevel | null | undefined>(undefined);
  const [skipped, setSkipped] = useState(false);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLevel(loadDifficultyLevel());
  }, []);

  const ready = level !== undefined && (level !== null || skipped);

  useEffect(() => {
    if (!ready) return;
    setLoading(true);
    coursesApi
      .list({ limit: 6, level: level ?? undefined })
      .then((res) => setCourses(res.data))
      .catch(() => setCourses([]))
      .finally(() => setLoading(false));
  }, [ready, level]);

  if (level === undefined) {
    return <CourseGridSkeleton count={3} columns="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" />;
  }

  // Set loading in the same handler as the state change so the stale empty
  // state is never painted before the fetch effect runs.
  const applyLevel = (next: DifficultyLevel | null) => {
    setLoading(true);
    setLevel(next);
  };

  if (level === null && !skipped) {
    return (
      <DifficultyQuiz
        onComplete={(completed) => applyLevel(completed)}
        onSkip={() => {
          setLoading(true);
          setSkipped(true);
        }}
      />
    );
  }

  if (loading) {
    return <CourseGridSkeleton count={3} columns="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" />;
  }

  const retakeQuiz = () => {
    clearDifficultyLevel();
    setSkipped(false);
    applyLevel(null);
  };

  return (
    <>
      <p className="text-xs text-ink-500 mb-3">
        {level ? `Matched to your ${level} level. ` : 'Showing all levels. '}
        <button type="button" onClick={retakeQuiz} className="underline hover:text-ink-700">
          {level ? 'Retake the quiz' : 'Take the quiz'}
        </button>
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {courses.map((course) => (
          <div key={course.id} className="card p-4 flex flex-col justify-between">
            <div>
              <h3 className="font-semibold text-ink-900">{course.title}</h3>
              <p className="text-xs text-ink-500 line-clamp-2 mt-1">{course.description}</p>
            </div>
            <Link href={`/courses/${course.id}`} className="btn-secondary mt-3 inline-flex text-xs self-start">
              View course
            </Link>
          </div>
        ))}
        {courses.length === 0 && (
          <div className="col-span-full card p-4 text-xs text-ink-500">
            No recommended courses found.
          </div>
        )}
      </div>
    </>
  );
}

function DashboardContent() {
  const { user } = useAuthStore();
  const [userName, setUserName] = useState(user?.name ?? 'Student');
  const [tourActive, setTourActive] = useState(false);

  useEffect(() => {
    if (user?.name) {
      setUserName(user.name);
      return;
    }
    usersApi
      .getMe()
      .then((u) => setUserName(u.name ?? 'Student'))
      .catch(() => {});
  }, [user]);

  return (
    <div>
      <OnboardingModal onClose={() => setTourActive(true)} />
      <DashboardTour active={tourActive} />

      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-12 lg:col-span-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-ink-100 flex items-center justify-center text-xl font-bold">
                {userName?.slice(0, 1)}
              </div>
              <div>
                <h1 className="text-2xl font-semibold">Welcome back, {userName}</h1>
                <p className="text-sm text-ink-500 mt-0.5">
                  Here&apos;s what&apos;s happening with your learning
                </p>
              </div>
            </div>
            <div className="hidden md:flex gap-2">
              <Link href="/dashboard/courses" className="btn-secondary">My Courses</Link>
              <Link href="/" className="btn-primary" data-tour="browse">Browse</Link>
            </div>
          </div>

          <section className="mb-6" data-tour="continue-learning">
            <h2 className="section-heading">Continue learning</h2>
            <Suspense fallback={<ContinueLearningSkeletonList count={2} />}>
              <ContinueLearningSection />
            </Suspense>
          </section>

          <section className="mb-6" data-tour="recommended">
            <h2 className="section-heading">Recommended for you</h2>
            <Suspense fallback={<CourseGridSkeleton count={3} columns="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" />}>
              <CourseGridSection />
            </Suspense>
          </section>
        </div>

        <aside className="col-span-12 lg:col-span-4 space-y-4" data-tour="stats">
          <Suspense fallback={<QuickStatsSkeleton />}>
            <QuickStatsSection />
          </Suspense>

          <StreakTracker />

          <div className="card p-4">
            <h3 className="text-sm font-semibold">Achievements</h3>
            <p className="text-xs text-ink-500 mt-2">
              Complete courses to earn certificates and track your learning progress.
            </p>
          </div>

          <div className="card p-4">
            <h3 className="text-sm font-semibold">Certificates</h3>
            <p className="text-xs text-ink-500 mt-2">
              Complete courses to earn certificates.
            </p>
            <Link href="/dashboard/certificates" className="btn-secondary mt-3 inline-flex text-xs">
              View certificates
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function DashboardHomePage() {
  return <DashboardContent />;
}
