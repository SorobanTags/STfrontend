import { beforeEach, describe, expect, it } from 'vitest';
import type { Course, Enrollment } from '@/types';
import {
  OFFLINE_COURSES_KEY,
  getOfflineCourse,
  isCourseDownloaded,
  removeOfflineCourse,
  saveOfflineCourse,
} from './offline-lessons';

const course = { id: 'course-1', title: 'Soroban basics', modules: [] } as unknown as Course;
const enrollment = { id: 'enr-1', lessonProgress: [] } as unknown as Enrollment;

describe('offline lessons storage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('reports a course as not downloaded by default', () => {
    expect(isCourseDownloaded('course-1')).toBe(false);
    expect(getOfflineCourse('course-1')).toBeNull();
  });

  it('saves a course snapshot with enrollment and a timestamp', () => {
    expect(saveOfflineCourse('course-1', course, enrollment)).toBe(true);

    const snapshot = getOfflineCourse('course-1');
    expect(snapshot?.course).toEqual(course);
    expect(snapshot?.enrollment).toEqual(enrollment);
    expect(Number.isNaN(new Date(snapshot!.savedAt).getTime())).toBe(false);
    expect(isCourseDownloaded('course-1')).toBe(true);
  });

  it('keeps downloads for other courses intact', () => {
    saveOfflineCourse('course-1', course, enrollment);
    saveOfflineCourse('course-2', { ...course, id: 'course-2' }, enrollment);

    removeOfflineCourse('course-1');

    expect(isCourseDownloaded('course-1')).toBe(false);
    expect(isCourseDownloaded('course-2')).toBe(true);
  });

  it('ignores corrupted storage instead of throwing', () => {
    localStorage.setItem(OFFLINE_COURSES_KEY, '[not json');
    expect(isCourseDownloaded('course-1')).toBe(false);
    expect(saveOfflineCourse('course-1', course, enrollment)).toBe(true);
    expect(isCourseDownloaded('course-1')).toBe(true);
  });

  it('returns false when storage cannot be written', () => {
    const original = localStorage.setItem;
    localStorage.setItem = () => {
      throw new Error('QuotaExceededError');
    };
    try {
      expect(saveOfflineCourse('course-1', course, enrollment)).toBe(false);
    } finally {
      localStorage.setItem = original;
    }
  });
});
