import { describe, it, expect, vi } from 'vitest';
import { findUnmetPrerequisites } from './prerequisites';

const prereqs = [
  { id: 'c1', title: 'Basics of Stitching' },
  { id: 'c2', title: 'Pattern Making' },
  { id: 'c3', title: 'Fabric Selection' },
];

describe('findUnmetPrerequisites', () => {
  it('returns an empty list when there are no prerequisites', async () => {
    const isEnrolled = vi.fn().mockResolvedValue(false);
    await expect(findUnmetPrerequisites([], isEnrolled)).resolves.toEqual([]);
    expect(isEnrolled).not.toHaveBeenCalled();
  });

  it('returns every prerequisite when the student has taken none', async () => {
    const isEnrolled = vi.fn().mockResolvedValue(false);
    await expect(findUnmetPrerequisites(prereqs, isEnrolled)).resolves.toEqual(prereqs);
  });

  it('returns only the prerequisites the student has not taken, in original order', async () => {
    const isEnrolled = vi.fn(async (id: string) => id === 'c2');
    await expect(findUnmetPrerequisites(prereqs, isEnrolled)).resolves.toEqual([
      { id: 'c1', title: 'Basics of Stitching' },
      { id: 'c3', title: 'Fabric Selection' },
    ]);
  });

  it('returns an empty list when every prerequisite is satisfied', async () => {
    const isEnrolled = vi.fn().mockResolvedValue(true);
    await expect(findUnmetPrerequisites(prereqs, isEnrolled)).resolves.toEqual([]);
  });
});
