'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Check, X } from 'lucide-react';
import { useToastContext } from '@/components/ui/ToastProvider';
import { coursesApi } from '@/lib/api/services';
import { absoluteUrl, siteConfig } from '@/lib/seo';
import { analyzeCourseSeo, SEO_DESCRIPTION_RANGE, SEO_TITLE_RANGE } from '@/lib/utils/course-seo';
import { cn } from '@/lib/utils';
import type { Course } from '@/types';

export default function InstructorCourseSeoPage() {
  const { id } = useParams<{ id: string }>();
  const toast = useToastContext();
  const [course, setCourse] = useState<Course | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    coursesApi
      .get(id)
      .then((loaded) => {
        if (cancelled) return;
        setCourse(loaded);
        setTitle(loaded.title);
        setDescription(loaded.description ?? '');
      })
      .catch((error) => {
        console.error('Failed to load course for SEO', error);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const analysis = useMemo(
    () => (course ? analyzeCourseSeo({ ...course, title, description }) : null),
    [course, title, description],
  );

  const trimmedTitle = title.trim();
  const isDirty =
    course !== null && (trimmedTitle !== course.title || description.trim() !== (course.description ?? '').trim());
  const canSave = isDirty && trimmedTitle.length > 0 && !saving;

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!course || !canSave) return;

    setSaving(true);
    try {
      const updated = await coursesApi.update(course.id, {
        title: trimmedTitle,
        description: description.trim(),
      });
      setCourse(updated);
      setTitle(updated.title);
      setDescription(updated.description ?? '');
      toast.success({ title: 'SEO details saved' });
    } catch (error) {
      console.error('Failed to save course SEO', error);
      toast.error({
        title: 'Could not save changes',
        description: 'Please try again.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="h-64 animate-pulse rounded-2xl bg-ink-100" aria-busy="true" />;
  }

  if (!course || !analysis) {
    return (
      <div className="card p-10 text-center">
        <p className="text-sm font-medium text-[#26215C]">Course not found</p>
        <Link href="/dashboard/instructor/courses" className="btn-primary mt-4 inline-flex">
          Back to my courses
        </Link>
      </div>
    );
  }

  const previewTitle = `${trimmedTitle || course.title} | ${siteConfig.name}`;
  const previewDescription = description.trim() || siteConfig.description;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/dashboard/instructor/courses"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#5A5578] hover:text-[#26215C]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            My courses
          </Link>
          <h1 className="mt-1 text-2xl font-semibold text-[#26215C]">SEO optimisation</h1>
          <p className="mt-1 text-sm text-[#5A5578]">{course.title}</p>
        </div>
        <div className="text-right">
          <p className="text-xs font-medium uppercase tracking-wide text-[#5A5578]">SEO score</p>
          <p className="text-3xl font-semibold text-[#26215C]" data-testid="seo-score">
            {analysis.score}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={handleSave} className="card space-y-4 p-6" aria-label="Search metadata">
          <div>
            <label htmlFor="seo-title" className="block text-sm font-medium text-[#26215C]">
              Course title
            </label>
            <input
              id="seo-title"
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D3D0F2] px-3 py-2 text-sm"
            />
            <p className="mt-1 text-xs text-[#5A5578]">
              {analysis.titleLength} / {SEO_TITLE_RANGE.max} characters
            </p>
          </div>

          <div>
            <label htmlFor="seo-description" className="block text-sm font-medium text-[#26215C]">
              Meta description
            </label>
            <textarea
              id="seo-description"
              rows={5}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D3D0F2] px-3 py-2 text-sm"
            />
            <p className="mt-1 text-xs text-[#5A5578]">
              {analysis.descriptionLength} / {SEO_DESCRIPTION_RANGE.max} characters
            </p>
          </div>

          <button type="submit" className="btn-primary" disabled={!canSave}>
            {saving ? 'Saving…' : 'Save SEO details'}
          </button>
        </form>

        <div className="space-y-6">
          <section className="card p-6" aria-labelledby="seo-preview-heading">
            <h2 id="seo-preview-heading" className="text-sm font-semibold text-[#26215C]">
              Search result preview
            </h2>
            <div className="mt-3 space-y-1">
              <p className="truncate text-xs text-[#1A7F37]">{absoluteUrl(`/courses/${course.id}`)}</p>
              <p className="truncate text-lg text-[#1A0DAB]">{previewTitle}</p>
              <p className="line-clamp-2 text-sm text-[#4D5156]">{previewDescription}</p>
            </div>
          </section>

          <section className="card p-6" aria-labelledby="seo-checks-heading">
            <h2 id="seo-checks-heading" className="text-sm font-semibold text-[#26215C]">
              Checklist
            </h2>
            <ul className="mt-3 space-y-3">
              {analysis.checks.map((check) => (
                <li key={check.id} className="flex items-start gap-3">
                  <span
                    className={cn(
                      'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full',
                      check.passed ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700',
                    )}
                    aria-hidden="true"
                  >
                    {check.passed ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-[#26215C]">
                      {check.label}
                      <span className="sr-only">{check.passed ? ' (passed)' : ' (needs attention)'}</span>
                    </p>
                    {!check.passed && <p className="text-xs text-[#5A5578]">{check.hint}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
