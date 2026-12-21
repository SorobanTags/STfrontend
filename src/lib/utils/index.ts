import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, formatDistanceToNow } from 'date-fns';
import type { CourseStatus } from '@/types';

/** Merge conditional class names (clsx) and resolve Tailwind conflicts (tailwind-merge). */
export const cn = (...i: ClassValue[]) => twMerge(clsx(i));

/**
 * Shorten a Stellar address to its first `chars + 1` and last `chars` characters,
 * e.g. `GABCD...WXYZ`. Returns an empty string for an empty address.
 */
export const shortAddress = (a: string, chars = 4) =>
  a ? `${a.slice(0, chars + 1)}...${a.slice(-chars)}` : '';

/** Copy text to the system clipboard. Resolves when the browser accepts the write. */
export const copyToClipboard = (text: string) => navigator.clipboard.writeText(text);

/**
 * Convert USDC price (already in human-readable form from backend) to display string.
 * Rounds half-cents up (1.005 -> "$1.01", which plain toFixed rounds down), puts the
 * sign before the symbol ("-$5.00"), and shows "—" instead of "$NaN" when the price
 * is missing or not a number.
 */
export const formatUsdc = (price: number | string | null | undefined): string => {
  const value = typeof price === 'number' ? price : parseFloat(String(price ?? ''));
  if (!Number.isFinite(value)) return '—';
  const cents = Math.round((Math.abs(value) + Number.EPSILON) * 100);
  const sign = value < 0 && cents > 0 ? '-' : '';
  return `${sign}$${(cents / 100).toFixed(2)}`;
};

/** Convert stroops to USDC */
export const stroopsToUsdc = (stroops: string | bigint) => {
  const v = BigInt(stroops);
  const stroopsPerUsdc = BigInt(10_000_000);
  return parseFloat(`${v / stroopsPerUsdc}.${(v % stroopsPerUsdc).toString().padStart(7, '0')}`).toFixed(2);
};

/** Convert USDC amount to stroops */
export const usdcToStroops = (usdc: number | string): bigint => {
  const raw = String(usdc).trim();
  if (!/^\d*\.?\d*$/.test(raw) || raw === '' || raw === '.') {
    throw new Error('usdcToStroops: amount must be a non-negative number');
  }
  const [wholePart, fractionPart] = raw.split('.');
  const whole = wholePart || '0';
  const fraction = fractionPart ?? '';
  const stroopsPerUsdc = BigInt(10_000_000);
  return BigInt(whole) * stroopsPerUsdc + BigInt(fraction.padEnd(7, '0').slice(0, 7));
};

/** Format an ISO date string as `MMM d, yyyy` (e.g. `Jan 5, 2026`). Returns '—' for null. */
export const formatDate    = (d: string | null) => d ? format(new Date(d), 'MMM d, yyyy') : '—';
/** Format an ISO date string relative to now (e.g. `3 days ago`). Returns '—' for null. */
export const timeAgo       = (d: string | null) => d ? formatDistanceToNow(new Date(d), { addSuffix: true }) : '—';

/** Format seconds into mm:ss or h:mm:ss */
export const formatDuration = (secs: number): string => {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
};

/** Total duration of all lessons in minutes */
export const courseTotalMins = (totalSecs: number) => Math.ceil(totalSecs / 60);

/** Student-facing time estimate from total seconds, e.g. "45 min" or "2h 5m" */
export const formatCourseDuration = (totalSecs: number): string => {
  const mins = courseTotalMins(totalSecs);
  if (totalSecs < 3600) return `${mins} min`;
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
};

export const courseStatusBadge = (status: CourseStatus): string => {
  const map: Record<CourseStatus, string> = {
    DRAFT:    'badge-draft',
    PENDING:  'badge-pending',
    ACTIVE:   'badge-active',
    PAUSED:   'badge-paused',
    ARCHIVED: 'badge-archived',
  };
  return map[status] ?? 'badge';
};

/** Map a course level (Beginner, Intermediate, Advanced) to its chip CSS class. Falls back to `badge`. */
export const levelChip = (level: string): string => {
  const map: Record<string, string> = {
    Beginner:     'chip-beginner',
    Intermediate: 'chip-intermediate',
    Advanced:     'chip-advanced',
  };
  return map[level] ?? 'badge';
};

/** Generate a unique course ID */
export const generateCourseId = (category: string) => {
  const slug = category.toUpperCase().replace(/\s+/g, '-').slice(0, 8);
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `COURSE-${slug}-${rand}`;
};

export { getCategoryEmoji } from './category';
