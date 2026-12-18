'use client';

import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, BookOpen, Trash2 } from 'lucide-react';
import { learningPathsApi, usersApi } from '@/lib/api/services';
import { useToastContext } from '@/components/ui/ToastProvider';
import {
  moveCourseInPath,
  toggleCourseInPath,
  validateLearningPath,
} from '@/components/instructor/learning-path-utils';
import type { Course, LearningPath } from '@/types';

export default function LearningPathsPage() {
  const toast = useToastContext();
  const [courses, setCourses] = useState<Course[]>([]);
  const [paths, setPaths] = useState<LearningPath[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [courseIds, setCourseIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([usersApi.getInstructorStats(), learningPathsApi.list()])
      .then(([stats, existing]) => {
        if (!active) return;
        setCourses(stats?.courses ?? []);
        setPaths(existing);
      })
      .catch((err) => {
        console.error('Failed to load learning paths', err);
        toast.error({
          title: 'Unable to load learning paths',
          description: 'Please refresh the page and try again.',
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [toast]);

  const courseTitle = (id: string) => courses.find((c) => c.id === id)?.title ?? 'Unknown course';

  const handleSave = async () => {
    const validationError = validateLearningPath({ title, courseIds });
    setError(validationError);
    if (validationError) return;

    setSaving(true);
    try {
      const created = await learningPathsApi.create({
        title: title.trim(),
        description: description.trim() || null,
        courseIds,
      });
      setPaths((current) => [created, ...current]);
      setTitle('');
      setDescription('');
      setCourseIds([]);
      toast.success({ title: 'Learning path saved', description: created.title });
    } catch (err) {
      console.error('Failed to save learning path', err);
      toast.error({ title: 'Could not save learning path', description: 'Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await learningPathsApi.remove(id);
      setPaths((current) => current.filter((p) => p.id !== id));
    } catch (err) {
      console.error('Failed to delete learning path', err);
      toast.error({ title: 'Could not delete learning path', description: 'Please try again.' });
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="section-heading">Learning paths</h1>
        <p className="text-sm text-ink-500 mt-0.5">
          Group your courses into an ordered curriculum that students can follow step by step.
        </p>
      </div>

      {/* ── Builder ─────────────────────────────────────────── */}
      <section className="card p-6 space-y-5" aria-labelledby="builder-heading">
        <h2 id="builder-heading" className="font-semibold text-ink-900">New learning path</h2>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="path-title" className="block text-sm font-medium text-ink-700 mb-1">
              Title
            </label>
            <input
              id="path-title"
              type="text"
              className="input w-full"
              value={title}
              maxLength={120}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Tailoring Fundamentals"
            />
          </div>
          <div>
            <label htmlFor="path-description" className="block text-sm font-medium text-ink-700 mb-1">
              Description <span className="text-ink-400">(optional)</span>
            </label>
            <input
              id="path-description"
              type="text"
              className="input w-full"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </div>

        <fieldset>
          <legend className="text-sm font-medium text-ink-700 mb-2">
            Courses {loading ? '' : `(${courses.length} available)`}
          </legend>
          {loading ? (
            <p className="text-sm text-ink-400">Loading your courses…</p>
          ) : courses.length === 0 ? (
            <p className="text-sm text-ink-400">You have no courses yet. Create one to add it to a path.</p>
          ) : (
            <ul className="grid gap-2 md:grid-cols-2">
              {courses.map((course) => (
                <li key={course.id}>
                  <label className="flex items-center gap-2 rounded-xl border border-ink-100 px-3 py-2 text-sm cursor-pointer hover:bg-ink-50">
                    <input
                      type="checkbox"
                      checked={courseIds.includes(course.id)}
                      onChange={() => setCourseIds((current) => toggleCourseInPath(current, course.id))}
                    />
                    <span className="truncate">{course.title}</span>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </fieldset>

        {courseIds.length > 0 && (
          <div>
            <h3 className="text-sm font-medium text-ink-700 mb-2">Sequence</h3>
            <ol className="space-y-2">
              {courseIds.map((id, index) => (
                <li
                  key={id}
                  className="flex items-center gap-3 rounded-xl bg-ink-50 px-3 py-2 text-sm"
                >
                  <span className="w-6 text-ink-500">{index + 1}.</span>
                  <span className="flex-1 truncate">{courseTitle(id)}</span>
                  <button
                    type="button"
                    className="btn-secondary p-1"
                    aria-label={`Move ${courseTitle(id)} up`}
                    disabled={index === 0}
                    onClick={() => setCourseIds((c) => moveCourseInPath(c, index, 'up'))}
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    className="btn-secondary p-1"
                    aria-label={`Move ${courseTitle(id)} down`}
                    disabled={index === courseIds.length - 1}
                    onClick={() => setCourseIds((c) => moveCourseInPath(c, index, 'down'))}
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ol>
          </div>
        )}

        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}

        <div>
          <button type="button" className="btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : 'Save learning path'}
          </button>
        </div>
      </section>

      {/* ── Existing paths ──────────────────────────────────── */}
      <section aria-labelledby="existing-heading" className="space-y-3">
        <h2 id="existing-heading" className="font-semibold text-ink-900">Your paths</h2>
        {!loading && paths.length === 0 && (
          <div className="card p-8 text-center">
            <BookOpen className="w-10 h-10 text-saffron-300 mx-auto mb-3" />
            <p className="text-sm text-ink-500">No learning paths yet.</p>
          </div>
        )}
        {paths.map((path) => (
          <article key={path.id} className="card p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-semibold text-ink-900">{path.title}</h3>
                {path.description && (
                  <p className="text-sm text-ink-500 mt-0.5">{path.description}</p>
                )}
              </div>
              <button
                type="button"
                className="btn-secondary p-1"
                aria-label={`Delete ${path.title}`}
                onClick={() => handleDelete(path.id)}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <ol className="mt-3 list-decimal pl-5 text-sm text-ink-700 space-y-1">
              {path.courseIds.map((id) => (
                <li key={id}>{courseTitle(id)}</li>
              ))}
            </ol>
          </article>
        ))}
      </section>
    </div>
  );
}
