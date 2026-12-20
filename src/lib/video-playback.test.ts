import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PLAYBACK_SPEED,
  MAX_PLAYBACK_SPEED,
  MIN_PLAYBACK_SPEED,
  PLAYBACK_SPEEDS,
  clampPlaybackSpeed,
  formatPlaybackSpeed,
  stepPlaybackSpeed,
} from './video-playback';

describe('video playback speed helpers', () => {
  it('covers the full 0.5x to 2x preset range in order', () => {
    expect(PLAYBACK_SPEEDS[0]).toBe(MIN_PLAYBACK_SPEED);
    expect(PLAYBACK_SPEEDS[PLAYBACK_SPEEDS.length - 1]).toBe(MAX_PLAYBACK_SPEED);
    expect([...PLAYBACK_SPEEDS]).toEqual([...PLAYBACK_SPEEDS].sort((a, b) => a - b));
  });

  it('clamps rates to the supported range and defaults invalid values', () => {
    expect(clampPlaybackSpeed(0.1)).toBe(0.5);
    expect(clampPlaybackSpeed(3)).toBe(2);
    expect(clampPlaybackSpeed(1.25)).toBe(1.25);
    expect(clampPlaybackSpeed(Number.NaN)).toBe(DEFAULT_PLAYBACK_SPEED);
    expect(clampPlaybackSpeed(Number.POSITIVE_INFINITY)).toBe(DEFAULT_PLAYBACK_SPEED);
  });

  it('formats speeds consistently', () => {
    expect(formatPlaybackSpeed(0.5)).toBe('0.5×');
    expect(formatPlaybackSpeed(1)).toBe('1×');
    expect(formatPlaybackSpeed(1.25)).toBe('1.25×');
    expect(formatPlaybackSpeed(1.5)).toBe('1.5×');
    expect(formatPlaybackSpeed(2)).toBe('2×');
  });

  it('steps to the next and previous presets and stops at the bounds', () => {
    expect(stepPlaybackSpeed(1, 1)).toBe(1.25);
    expect(stepPlaybackSpeed(1.75, 1)).toBe(2);
    expect(stepPlaybackSpeed(2, 1)).toBe(2);
    expect(stepPlaybackSpeed(1, -1)).toBe(0.75);
    expect(stepPlaybackSpeed(0.75, -1)).toBe(0.5);
    expect(stepPlaybackSpeed(0.5, -1)).toBe(0.5);
  });

  it('snaps non-preset current rates to the nearest category in the step direction', () => {
    expect(stepPlaybackSpeed(1.1, 1)).toBe(1.25);
    expect(stepPlaybackSpeed(1.1, -1)).toBe(1);
  });
});
