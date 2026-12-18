/**
 * Search-engine checks for an instructor's course (#266). Pure functions so the
 * SEO page and its tests share one definition of "good" metadata.
 */

/** Google typically truncates titles around 60 characters and shows ~160 of a description. */
export const SEO_TITLE_RANGE = { min: 30, max: 60 } as const;
export const SEO_DESCRIPTION_RANGE = { min: 120, max: 160 } as const;

export interface CourseSeoInput {
  title: string;
  description: string | null;
  category?: string | null;
  thumbnailUrl?: string | null;
  totalLessons?: number | null;
}

export interface CourseSeoCheck {
  id: 'title-length' | 'description-length' | 'category' | 'thumbnail' | 'lessons';
  label: string;
  passed: boolean;
  hint: string;
}

export interface CourseSeoAnalysis {
  checks: CourseSeoCheck[];
  /** Share of checks passed, 0–100, rounded. */
  score: number;
  titleLength: number;
  descriptionLength: number;
}

export function analyzeCourseSeo(course: CourseSeoInput): CourseSeoAnalysis {
  const title = course.title.trim();
  const description = (course.description ?? '').trim();
  const titleLength = title.length;
  const descriptionLength = description.length;

  const checks: CourseSeoCheck[] = [
    {
      id: 'title-length',
      label: 'Title length',
      passed: titleLength >= SEO_TITLE_RANGE.min && titleLength <= SEO_TITLE_RANGE.max,
      hint: `Use ${SEO_TITLE_RANGE.min}–${SEO_TITLE_RANGE.max} characters so search results don't cut it off.`,
    },
    {
      id: 'description-length',
      label: 'Description length',
      passed:
        descriptionLength >= SEO_DESCRIPTION_RANGE.min &&
        descriptionLength <= SEO_DESCRIPTION_RANGE.max,
      hint: `Write ${SEO_DESCRIPTION_RANGE.min}–${SEO_DESCRIPTION_RANGE.max} characters summarising what students will learn.`,
    },
    {
      id: 'category',
      label: 'Category set',
      passed: Boolean(course.category?.trim()),
      hint: 'Pick a category so the course appears in category searches and filters.',
    },
    {
      id: 'thumbnail',
      label: 'Thumbnail image',
      passed: Boolean(course.thumbnailUrl),
      hint: 'A thumbnail is used for social previews and course cards.',
    },
    {
      id: 'lessons',
      label: 'Has lessons',
      passed: (course.totalLessons ?? 0) > 0,
      hint: 'Add at least one lesson so the course content can be described accurately.',
    },
  ];

  const passedCount = checks.filter((check) => check.passed).length;

  return {
    checks,
    score: Math.round((passedCount / checks.length) * 100),
    titleLength,
    descriptionLength,
  };
}
