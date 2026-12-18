import { describe, expect, it } from 'vitest';
import {
  moveCourseInPath,
  toggleCourseInPath,
  validateLearningPath,
} from '@/components/instructor/learning-path-utils';

describe('toggleCourseInPath', () => {
  it('appends a course that is not yet in the path', () => {
    expect(toggleCourseInPath(['a'], 'b')).toEqual(['a', 'b']);
  });

  it('removes a course that is already in the path', () => {
    expect(toggleCourseInPath(['a', 'b', 'c'], 'b')).toEqual(['a', 'c']);
  });

  it('does not mutate the input array', () => {
    const input = ['a'];
    toggleCourseInPath(input, 'b');
    expect(input).toEqual(['a']);
  });
});

describe('moveCourseInPath', () => {
  it('swaps a course with the previous one when moving up', () => {
    expect(moveCourseInPath(['a', 'b', 'c'], 2, 'up')).toEqual(['a', 'c', 'b']);
  });

  it('swaps a course with the next one when moving down', () => {
    expect(moveCourseInPath(['a', 'b', 'c'], 0, 'down')).toEqual(['b', 'a', 'c']);
  });

  it('returns the same order when moving the first course up', () => {
    const input = ['a', 'b'];
    expect(moveCourseInPath(input, 0, 'up')).toEqual(['a', 'b']);
  });

  it('returns the same order when moving the last course down', () => {
    const input = ['a', 'b'];
    expect(moveCourseInPath(input, 1, 'down')).toEqual(['a', 'b']);
  });

  it('does not mutate the input array', () => {
    const input = ['a', 'b'];
    moveCourseInPath(input, 1, 'up');
    expect(input).toEqual(['a', 'b']);
  });
});

describe('validateLearningPath', () => {
  it('accepts a titled path with at least one course', () => {
    expect(validateLearningPath({ title: 'Tailoring 101', courseIds: ['c1'] })).toBeNull();
  });

  it('rejects a blank title', () => {
    expect(validateLearningPath({ title: '   ', courseIds: ['c1'] })).toMatch(/title/i);
  });

  it('rejects a path with no courses', () => {
    expect(validateLearningPath({ title: 'Empty', courseIds: [] })).toMatch(/at least one course/i);
  });

  it('rejects titles longer than 120 characters', () => {
    expect(
      validateLearningPath({ title: 'x'.repeat(121), courseIds: ['c1'] }),
    ).toMatch(/120/);
  });
});
