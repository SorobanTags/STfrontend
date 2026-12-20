export const MIN_PLAYBACK_SPEED = 0.5;
export const MAX_PLAYBACK_SPEED = 2;
export const DEFAULT_PLAYBACK_SPEED = 1;

export const PLAYBACK_SPEEDS = [
  0.5, 0.75, 1, 1.25, 1.5, 1.75, 2,
] as const;

export function clampPlaybackSpeed(rate: number): number {
  if (!Number.isFinite(rate)) return DEFAULT_PLAYBACK_SPEED;
  const clamped = Math.min(MAX_PLAYBACK_SPEED, Math.max(MIN_PLAYBACK_SPEED, rate));
  return Math.round(clamped * 100) / 100;
}

export function formatPlaybackSpeed(rate: number): string {
  const clamped = clampPlaybackSpeed(rate);
  const label = Number.isInteger(clamped)
    ? String(clamped)
    : clamped.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
  return `${label}×`;
}

export function stepPlaybackSpeed(current: number, direction: 1 | -1): number {
  const rate = clampPlaybackSpeed(current);
  if (direction > 0) {
    const next = PLAYBACK_SPEEDS.find((speed) => speed > rate + 1e-6);
    return next ?? MAX_PLAYBACK_SPEED;
  }
  const previous = [...PLAYBACK_SPEEDS].reverse().find((speed) => speed < rate - 1e-6);
  return previous ?? MIN_PLAYBACK_SPEED;
}
