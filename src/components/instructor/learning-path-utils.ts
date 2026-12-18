/**
 * Pure helpers for the instructor learning-path (curriculum) builder.
 * Kept free of React so they can be unit tested directly.
 */

/** Adds the course to the end of the sequence, or removes it if already present. */
export function toggleCourseInPath(courseIds: string[], courseId: string): string[] {
  return courseIds.includes(courseId)
    ? courseIds.filter((id) => id !== courseId)
    : [...courseIds, courseId];
}

/**
 * Swaps the course at `index` with its neighbour in `direction`.
 * Returns the input unchanged when the move would go out of bounds.
 */
export function moveCourseInPath(
  courseIds: string[],
  index: number,
  direction: 'up' | 'down',
): string[] {
  const target = direction === 'up' ? index - 1 : index + 1;
  if (index < 0 || index >= courseIds.length || target < 0 || target >= courseIds.length) {
    return courseIds;
  }
  const next = [...courseIds];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

/** Returns a validation message for the builder form, or null when it can be saved. */
export function validateLearningPath(input: { title: string; courseIds: string[] }): string | null {
  if (!input.title.trim()) return 'Give your learning path a title.';
  if (input.title.trim().length > 120) return 'Title must be 120 characters or fewer.';
  if (input.courseIds.length === 0) return 'Add at least one course to the path.';
  return null;
}
