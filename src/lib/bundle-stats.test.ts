import { describe, expect, it } from 'vitest';
import { bundleTotals } from './bundle-stats';

describe('bundleTotals (#201)', () => {
  it('sums course durations (seconds) into hours and lessons into lectures', () => {
    expect(
      bundleTotals([
        { totalDuration: 5400, totalLessons: 12 },
        { totalDuration: 9000, totalLessons: 20 },
      ]),
    ).toEqual({ totalHours: 4, totalLectures: 32 });
  });

  it('treats missing values as zero', () => {
    expect(bundleTotals([{ totalDuration: undefined as never, totalLessons: null as never }])).toEqual({
      totalHours: 0,
      totalLectures: 0,
    });
  });
});
