"use client";

import {
  useEffect,
  useState,
  useRef,
  useCallback,
  useMemo,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { usePathname, useParams, useRouter, useSearchParams } from 'next/navigation';
import {
  CheckCircle2, Circle, ChevronDown, ChevronRight, Loader2, ArrowLeft,
  Download,
} from 'lucide-react';
import Link from 'next/link';
import { coursesApi, enrollmentsApi, lessonsApi } from '@/lib/api/services';
import { useAuthStore } from '@/lib/hooks/use-auth-store';
import { formatDuration, cn } from '@/lib/utils';
import { flatLessons, getCourseProgress } from '@/lib/course-progress';
import CourseCompletionModal from '@/components/learn/CourseCompletionModal';
import { AutoplayCountdown } from '@/components/learn/AutoplayCountdown';
import NotesPanel from '@/components/learn/NotesPanel';
import { VideoPlayer } from '@/components/learn/VideoPlayer';
import { QnaSection } from '@/components/player';
import {
  getOfflineCourse,
  isCourseDownloaded,
  removeOfflineCourse,
  saveOfflineCourse,
} from '@/lib/offline-lessons';
import type { Course, Enrollment, Lesson, QnaQuestion } from '@/types';

// ── Constants ──────────────────────────────────────────────────────────────
const AUTOPLAY_STORAGE_KEY = 'sorobanlard:autoplay';
const NO_QNA_QUESTIONS: QnaQuestion[] = [];
type SidebarTab = 'lessons' | 'notes' | 'qa' | 'resources';

const SIDEBAR_TABS: { id: SidebarTab; label: string }[] = [
  { id: 'lessons', label: 'Lessons' },
  { id: 'resources', label: 'Resources' },
  { id: 'notes', label: 'Notes' },
  { id: 'qa', label: 'Q&A' },
];

const SIDEBAR_TABPANEL_ID = 'learn-sidebar-tabpanel';

export default function LearnPage() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const requestedLessonId = searchParams.get("lesson");
  const currentUser = useAuthStore((s) => s.user);

  const [course, setCourse] = useState<Course | null>(null);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>("lessons");
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [isOnline, setIsOnline] = useState(true);

  // ── Autoplay state ───────────────────────────────────────────────────────
  const [autoplay, setAutoplay] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const stored = window.localStorage.getItem(AUTOPLAY_STORAGE_KEY);
    return stored === null ? true : stored === 'true';
  });
  const [showCountdown, setShowCountdown] = useState(false);

  const previousCompletedCountRef = useRef<number | null>(null);
  const hasInitializedCompletionStateRef = useRef(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const requestedLessonIdRef = useRef(requestedLessonId);
  const tabRefs = useRef<Partial<Record<SidebarTab, HTMLButtonElement | null>>>({});

  useEffect(() => {
    requestedLessonIdRef.current = requestedLessonId;
  }, [requestedLessonId]);

  const selectLesson = useCallback((lesson: Lesson) => {
    setShowCountdown(false);
    setActiveLesson(lesson);

    const params = new URLSearchParams(searchParams.toString());
    params.set('lesson', lesson.id);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [pathname, router, searchParams]);

  // ── Derived: next lesson ─────────────────────────────────────────────────
  const nextLesson = useMemo<Lesson | null>(() => {
    if (!course || !activeLesson) return null;
    const all = flatLessons(course);
    const idx = all.findIndex((l) => l.id === activeLesson.id);
    return idx >= 0 && idx < all.length - 1 ? all[idx + 1] : null;
  }, [course, activeLesson]);

  // ── Persist autoplay preference ──────────────────────────────────────────
  const handleAutoplayChange = useCallback((enabled: boolean) => {
    setAutoplay(enabled);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(AUTOPLAY_STORAGE_KEY, String(enabled));
    }
    // If the user turns autoplay off while the countdown is visible, cancel it
    if (!enabled) setShowCountdown(false);
  }, []);

  // ── Video ended handler ──────────────────────────────────────────────────
  const handleVideoEnded = useCallback(() => {
    if (autoplay && nextLesson) {
      setShowCountdown(true);
    }
    // If autoplay is off or there's no next lesson the video just stops
  }, [autoplay, nextLesson]);

  // ── Navigate to next lecture ─────────────────────────────────────────────
  const goToNext = useCallback(() => {
    if (!nextLesson) return;
    selectLesson(nextLesson);
  }, [nextLesson, selectLesson]);

  const cancelCountdown = useCallback(() => {
    setShowCountdown(false);
  }, []);

  // ── Online / offline tracking ────────────────────────────────────────────
  useEffect(() => {
    setIsOnline(navigator.onLine);
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // ── Initial data load (falls back to the downloaded copy when offline) ───
  useEffect(() => {
    const applyCourseData = (c: Course, e: Enrollment) => {
      setCourse(c);
      setEnrollment(e);
      const allLessons = flatLessons(c);
      const completedIds = new Set(
        e.lessonProgress?.filter((p: { completed: boolean }) => p.completed).map((p: { lessonId: string }) => p.lessonId),
      );
      const first = allLessons.find((l) => !completedIds.has(l.id)) ?? allLessons[0];
      const requestedLesson = allLessons.find(
        (lesson) => lesson.id === requestedLessonIdRef.current,
      );
      const initialLesson = requestedLesson ?? first;
      if (initialLesson) setActiveLesson(initialLesson);

      const moduleToOpen = initialLesson
        ? c.modules?.find((module) => module.lessons.some((lesson) => lesson.id === initialLesson.id))
        : c.modules?.[0];
      const openModule = moduleToOpen ?? c.modules?.[0];
      if (openModule) setExpanded({ [openModule.id]: true });
    };

    Promise.all([
      coursesApi.get(id),
      enrollmentsApi.get(id),
    ]).then(([c, e]) => {
      // Keep a downloaded copy up to date while online
      if (isCourseDownloaded(id)) saveOfflineCourse(id, c, e);
      setDownloaded(isCourseDownloaded(id));
      applyCourseData(c, e);
    })
    .catch(() => {
      const snapshot = getOfflineCourse(id);
      if (!snapshot) {
        console.error('Failed to load course and no offline copy is available');
        return;
      }
      setDownloaded(true);
      applyCourseData(snapshot.course, snapshot.enrollment);
    })
    .finally(() => setLoading(false));
  }, [id]);

  // Deep links and browser back/forward can change ?lesson= without reloading.
  useEffect(() => {
    if (!course || !requestedLessonId) return;
    const allLessons = flatLessons(course);
    const requested = allLessons.find((lesson) => lesson.id === requestedLessonId);
    if (!requested || requested.id === activeLesson?.id) return;

    setActiveLesson(requested);
    const lessonModule = course.modules?.find((item) =>
      item.lessons.some((lesson) => lesson.id === requested.id),
    );
    if (lessonModule) {
      setExpanded((prev) =>
        prev[lessonModule.id] ? prev : { ...prev, [lessonModule.id]: true },
      );
    }
  }, [course, requestedLessonId, activeLesson?.id]);

  const handleToggleDownload = () => {
    if (!course || !enrollment) return;
    if (downloaded) {
      removeOfflineCourse(id);
      setDownloaded(false);
      return;
    }
    setDownloaded(saveOfflineCourse(id, course, enrollment));
  };

  // ── Course completion detection ──────────────────────────────────────────
  useEffect(() => {
    if (!course || !enrollment) return;

    const { completed: completedCount, total: totalLessons } = getCourseProgress(course, enrollment);
    const isComplete = totalLessons > 0 && completedCount >= totalLessons;
    const previouslyIncomplete =
      previousCompletedCountRef.current === null ||
      previousCompletedCountRef.current < totalLessons;
    const newlyCompleted =
      hasInitializedCompletionStateRef.current && previouslyIncomplete && isComplete;

    previousCompletedCountRef.current = completedCount;
    hasInitializedCompletionStateRef.current = true;

    if (!isComplete) {
      setShowCompletionModal(false);
      return;
    }

    const storageKey = `course-completion:${course.id}`;
    const hasSeenModal =
      typeof window !== 'undefined' &&
      window.localStorage.getItem(storageKey) === 'true';

    if (newlyCompleted && !hasSeenModal) {
      setShowCompletionModal(true);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(storageKey, "true");
      }
    } else {
      setShowCompletionModal(false);
    }
  }, [course, enrollment]);

  // ── Dismiss countdown when lesson changes (e.g. sidebar click) ──────────
  useEffect(() => {
    setShowCountdown(false);
  }, [activeLesson]);

  // ── Helpers ──────────────────────────────────────────────────────────────
  const isLessonCompleted = (lessonId: string) =>
    enrollment?.lessonProgress?.some(
      (p: { lessonId: string; completed: boolean }) => p.lessonId === lessonId && p.completed,
    ) ?? false;

  const handleMarkComplete = async () => {
    if (!activeLesson || !enrollment || marking) return;
    setMarking(true);
    try {
      await lessonsApi.markComplete(activeLesson.id, enrollment.id);
      const updated = await enrollmentsApi.get(id);
      setEnrollment(updated);
    } finally {
      setMarking(false);
    }
  };

  const { percent: progress } = getCourseProgress(course, enrollment);

  const handleTabKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLButtonElement>, currentTab: SidebarTab) => {
      const currentIndex = SIDEBAR_TABS.findIndex((tab) => tab.id === currentTab);
      let nextIndex: number | null = null;

      switch (event.key) {
        case 'ArrowRight':
        case 'ArrowDown':
          nextIndex = (currentIndex + 1) % SIDEBAR_TABS.length;
          break;
        case 'ArrowLeft':
        case 'ArrowUp':
          nextIndex = (currentIndex - 1 + SIDEBAR_TABS.length) % SIDEBAR_TABS.length;
          break;
        case 'Home':
          nextIndex = 0;
          break;
        case 'End':
          nextIndex = SIDEBAR_TABS.length - 1;
          break;
        default:
          return;
      }

      event.preventDefault();
      const nextTab = SIDEBAR_TABS[nextIndex].id;
      setSidebarTab(nextTab);
      tabRefs.current[nextTab]?.focus();
    },
    [],
  );

  // ── Render ────────────────────────────────────────────────────────────────
  if (loading) return (
    <div className="flex justify-center py-16">
      <Loader2 className="w-6 h-6 text-saffron-500 animate-spin" />
    </div>
  );

  if (!course)
    return (
      <div className="text-center py-16 text-ink-500">Course not found.</div>
    );

  return (
    <div className="-m-3 flex h-[calc(100vh-4rem)] flex-col overflow-hidden sm:-m-6 md:flex-row">
      {course && (
        <CourseCompletionModal
          open={showCompletionModal}
          onClose={() => setShowCompletionModal(false)}
          courseTitle={course.title}
          courseId={course.id}
        />
      )}

      {/* ── Main content ─────────────────────────────────────────────── */}
      <div className="flex flex-1 flex-col overflow-y-auto">
        <div className="flex items-center gap-3 border-b border-ink-100 px-4 py-3">
          <Link
            href={`/dashboard/courses/${id}`}
            className="flex items-center gap-1 text-sm text-ink-500 hover:text-ink-900"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back
          </Link>
          <span className="text-sm font-medium text-ink-900">{course.title}</span>
          <button
            type="button"
            onClick={handleToggleDownload}
            disabled={!enrollment}
            className="ml-auto flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-ink-600 transition-colors hover:bg-ink-50 disabled:opacity-50"
            aria-pressed={downloaded}
          >
            {downloaded ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-green-600" aria-hidden="true" />
                Downloaded
              </>
            ) : (
              <>
                <Download className="h-4 w-4" aria-hidden="true" />
                Download for offline
              </>
            )}
          </button>
        </div>

        {activeLesson ? (
          <div className="flex-1 p-4">
            {activeLesson.videoUrl && (
              <VideoPlayer
                ref={videoRef}
                src={activeLesson.videoUrl}
                videoQualities={activeLesson.videoQualities}
                lessonId={activeLesson.id}
                enrollmentId={enrollment?.id}
                onEnded={handleVideoEnded}
                autoplay={autoplay}
                onAutoplayChange={handleAutoplayChange}
              />
            )}

            <div className="mt-4 flex items-center justify-between">
              <h1 className="text-lg font-semibold text-ink-900">{activeLesson.title}</h1>
              <button
                type="button"
                onClick={handleMarkComplete}
                disabled={marking || !isOnline || isLessonCompleted(activeLesson.id)}
                title={!isOnline ? 'Progress can be saved once you are back online' : undefined}
                className={cn(
                  'flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors',
                  isLessonCompleted(activeLesson.id)
                    ? 'bg-green-50 text-green-700'
                    : 'bg-saffron-500 text-white hover:bg-saffron-600',
                )}
              >
                {marking ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : isLessonCompleted(activeLesson.id) ? (
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Circle className="h-4 w-4" aria-hidden="true" />
                )}
                {isLessonCompleted(activeLesson.id) ? 'Completed' : 'Mark complete'}
              </button>
            </div>

            {activeLesson.description && (
              <p className="mt-2 text-sm text-ink-500">{activeLesson.description}</p>
            )}

            {activeLesson.resources && activeLesson.resources.length > 0 && (
              <div className="mt-4 space-y-2">
                <h2 className="text-sm font-semibold text-ink-900">Resources</h2>
                {activeLesson.resources.map((r) => (
                  <a
                    key={r.id}
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm text-saffron-600 hover:underline"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    {r.title}
                  </a>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-1 items-center justify-center text-ink-500">
            Select a lesson to begin.
          </div>
        )}

        {showCountdown && nextLesson && (
          <AutoplayCountdown
            nextTitle={nextLesson.title}
            onComplete={goToNext}
            onCancel={cancelCountdown}
          />
        )}
      </div>

      {/* ── Sidebar ──────────────────────────────────────────────────── */}
      <aside className="w-full shrink-0 border-t border-ink-100 md:flex md:min-h-0 md:w-80 md:flex-col md:border-l md:border-t-0">
        <div className="border-b border-ink-100 p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-ink-900">Progress</span>
            <span className="text-ink-500">{progress}%</span>
          </div>
          <div
            role="progressbar"
            aria-label="Course progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            aria-valuetext={`${progress}% complete`}
            className="mt-2 h-2 w-full overflow-hidden rounded-full bg-ink-100"
          >
            <div
              className="h-full rounded-full bg-saffron-500 transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Course sidebar tabs"
          className="flex border-b border-ink-100"
        >
          {SIDEBAR_TABS.map((tab) => {
            const selected = sidebarTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(node) => {
                  tabRefs.current[tab.id] = node;
                }}
                id={`learn-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={SIDEBAR_TABPANEL_ID}
                tabIndex={selected ? 0 : -1}
                onClick={() => setSidebarTab(tab.id)}
                onKeyDown={(event) => handleTabKeyDown(event, tab.id)}
                className={cn(
                  'flex-1 border-b-2 py-2 text-sm font-medium transition-colors',
                  selected
                    ? '-mb-px border-saffron-500 text-saffron-600'
                    : 'border-transparent text-ink-500 hover:text-ink-700',
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div
          id={SIDEBAR_TABPANEL_ID}
          role="tabpanel"
          aria-labelledby={`learn-tab-${sidebarTab}`}
          tabIndex={0}
          className="min-h-0 overflow-y-auto p-2 focus:outline-none"
        >
          {sidebarTab === 'notes' && (
            activeLesson ? (
              <div className="flex h-96 flex-col">
                <NotesPanel
                  courseId={id}
                  lectureId={activeLesson.id}
                  videoRef={videoRef}
                  courseTitle={course.title}
                  lectureTitle={activeLesson.title}
                />
              </div>
            ) : (
              <p className="p-2 text-sm text-ink-500">Select a lesson to see notes.</p>
            )
          )}

          {sidebarTab === 'lessons' &&
            course.modules?.map((module) => {
              const isExpanded = Boolean(expanded[module.id]);
              const listId = `learn-module-${module.id}`;
              return (
                <div key={module.id} className="mb-1">
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    aria-controls={listId}
                    onClick={() =>
                      setExpanded((prev) => ({ ...prev, [module.id]: !prev[module.id] }))
                    }
                    className="flex w-full items-center justify-between rounded-lg px-2 py-2 text-left text-sm font-medium text-ink-900 hover:bg-ink-50"
                  >
                    <span>{module.title}</span>
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                  {isExpanded && (
                    <ul id={listId} className="mt-1 space-y-1">
                      {module.lessons.map((lesson) => (
                        <li key={lesson.id}>
                          <button
                            type="button"
                            onClick={() => selectLesson(lesson)}
                            aria-current={activeLesson?.id === lesson.id ? 'true' : undefined}
                            className={cn(
                              'flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm',
                              activeLesson?.id === lesson.id
                                ? 'bg-saffron-50 font-medium text-saffron-700'
                                : 'text-ink-600 hover:bg-ink-50',
                            )}
                          >
                            {isLessonCompleted(lesson.id) ? (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-green-500" aria-hidden="true" />
                            ) : (
                              <Circle className="h-4 w-4 shrink-0 text-ink-300" aria-hidden="true" />
                            )}
                            <span className="flex-1 truncate">{lesson.title}</span>
                            <span className="text-xs text-ink-400">
                              {formatDuration(lesson.videoDuration ?? 0)}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}

          {sidebarTab === 'resources' && (
            <div className="p-2 text-sm text-ink-500">
              {activeLesson?.resources && activeLesson.resources.length > 0 ? (
                activeLesson.resources.map((r) => (
                  <a
                    key={r.id}
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 py-1 text-saffron-600 hover:underline"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    {r.title}
                  </a>
                ))
              ) : (
                <p>No resources for this lesson.</p>
              )}
            </div>
          )}

          {sidebarTab === 'qa' && (
            <div className="p-2">
              {activeLesson ? (
                <QnaSection
                  key={activeLesson.id}
                  lessonId={activeLesson.id}
                  lessonTitle={activeLesson.title}
                  questions={NO_QNA_QUESTIONS}
                  currentUser={{ name: currentUser?.name ?? 'You', avatarUrl: currentUser?.avatarUrl ?? null }}
                />
              ) : (
                <p className="p-2 text-sm text-ink-500">
                  Select a lesson to view questions.
                </p>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
