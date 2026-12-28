import type { Course } from '@/types';

/**
 * Summary numbers for a course bundle (#201). Courses expose `totalDuration`
 * in seconds and `totalLessons`; the bundle page previously read
 * non-existent `totalHours`/`totalLectures` fields and always showed 0.
 */
export function bundleTotals(courses: Array<Pick<Course, 'totalDuration' | 'totalLessons'>>): {
  totalHours: number;
  totalLectures: number;
} {
  const seconds = courses.reduce((acc, c) => acc + (Number(c.totalDuration) || 0), 0);
  const lectures = courses.reduce((acc, c) => acc + (Number(c.totalLessons) || 0), 0);
  return { totalHours: seconds / 3600, totalLectures: lectures };
}
