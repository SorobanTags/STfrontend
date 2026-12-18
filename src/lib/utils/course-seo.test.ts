import { describe, expect, it } from 'vitest';
import { analyzeCourseSeo } from './course-seo';

const GOOD_DESCRIPTION = 'x'.repeat(140);

const complete = {
  title: 'Introduction to Tailoring for Beginners',
  description: GOOD_DESCRIPTION,
  category: 'Tailoring',
  thumbnailUrl: 'https://cdn.example.com/thumb.jpg',
  totalLessons: 12,
};

describe('analyzeCourseSeo', () => {
  it('scores 100 when every check passes', () => {
    const result = analyzeCourseSeo(complete);

    expect(result.score).toBe(100);
    expect(result.checks.every((check) => check.passed)).toBe(true);
  });

  it('flags titles outside the 30–60 character range', () => {
    expect(analyzeCourseSeo({ ...complete, title: 'Too short' }).checks[0].passed).toBe(false);
    expect(analyzeCourseSeo({ ...complete, title: 'x'.repeat(61) }).checks[0].passed).toBe(false);
    expect(analyzeCourseSeo({ ...complete, title: 'x'.repeat(30) }).checks[0].passed).toBe(true);
    expect(analyzeCourseSeo({ ...complete, title: 'x'.repeat(60) }).checks[0].passed).toBe(true);
  });

  it('measures the trimmed title and description', () => {
    const result = analyzeCourseSeo({
      ...complete,
      title: `   ${'t'.repeat(29)}   `,
      description: `  ${'d'.repeat(119)}  `,
    });

    expect(result.titleLength).toBe(29);
    expect(result.descriptionLength).toBe(119);
    expect(result.checks[0].passed).toBe(false);
    expect(result.checks[1].passed).toBe(false);
  });

  it('treats a null description as empty', () => {
    const result = analyzeCourseSeo({ ...complete, description: null });

    expect(result.descriptionLength).toBe(0);
    expect(result.checks[1].passed).toBe(false);
  });

  it('fails the category, thumbnail and lesson checks when they are missing', () => {
    const result = analyzeCourseSeo({
      ...complete,
      category: '  ',
      thumbnailUrl: null,
      totalLessons: 0,
    });
    const failed = result.checks.filter((check) => !check.passed).map((check) => check.id);

    expect(failed).toEqual(['category', 'thumbnail', 'lessons']);
    expect(result.score).toBe(40);
  });

  it('scores the share of passing checks', () => {
    // Only the category check passes here: 1 of 5 -> 20.
    const result = analyzeCourseSeo({ title: 'Short', description: null, category: 'Baking' });

    expect(result.checks.filter((check) => check.passed).map((check) => check.id)).toEqual([
      'category',
    ]);
    expect(result.score).toBe(20);
  });
});
