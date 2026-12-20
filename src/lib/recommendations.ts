import type { Course, Enrollment } from '@/types';

export interface RecommendationOptions {
  /** Maximum number of courses to return. Defaults to 6. */
  limit?: number;
}

const CATEGORY_WEIGHT = 3;
const LEVEL_WEIGHT = 2;
const LANGUAGE_WEIGHT = 1;

/**
 * Ranks catalogue courses the student has not enrolled in yet.
 *
 * Relevance is based on the student's enrolled courses:
 * - same category as an enrolled course: +3
 * - same level as an enrolled course: +2
 * - same language as an enrolled course: +1
 *
 * Ties are broken by rating, then by total enrollments. With no enrollments
 * (or no matching signals) the result falls back to the most popular courses.
 *
 * Pure function: it does not fetch data, so callers pass in the catalogue and
 * the student's enrollments.
 */
export function recommendCourses(
  candidates: Course[],
  enrollments: Enrollment[],
  options: RecommendationOptions = {},
): Course[] {
  const limit = options.limit ?? 6;

  const enrolledIds = new Set(enrollments.map((e) => e.courseId));
  const enrolledCourses = enrollments
    .map((e) => e.course)
    .filter((c): c is Course => Boolean(c));

  const categories = new Set(enrolledCourses.map((c) => c.category));
  const levels = new Set(enrolledCourses.map((c) => c.level));
  const languages = new Set(enrolledCourses.map((c) => c.language));

  const scored = candidates
    .filter((course) => !enrolledIds.has(course.id))
    .map((course) => {
      let score = 0;
      if (categories.has(course.category)) score += CATEGORY_WEIGHT;
      if (levels.has(course.level)) score += LEVEL_WEIGHT;
      if (languages.has(course.language)) score += LANGUAGE_WEIGHT;
      return { course, score };
    });

  scored.sort(
    (a, b) =>
      b.score - a.score ||
      (b.course.rating ?? 0) - (a.course.rating ?? 0) ||
      (b.course.totalEnrollments ?? 0) - (a.course.totalEnrollments ?? 0),
  );

  return scored.slice(0, Math.max(0, limit)).map((item) => item.course);
}
