import type { CoursePrerequisite } from '@/types';

/**
 * Returns the prerequisite courses the student has not taken yet, in their original order.
 * `isEnrolled` is injected so the check stays pure and testable; in the app pass
 * `enrollmentsApi.isEnrolled`.
 */
export async function findUnmetPrerequisites(
  prerequisites: CoursePrerequisite[],
  isEnrolled: (courseId: string) => Promise<boolean>,
): Promise<CoursePrerequisite[]> {
  const enrolled = await Promise.all(prerequisites.map((p) => isEnrolled(p.id)));
  return prerequisites.filter((_, i) => !enrolled[i]);
}
