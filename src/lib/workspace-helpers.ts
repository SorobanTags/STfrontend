/**
 * @fileoverview Self-contained TypeScript utility library providing formatting,
 * collection manipulation, validation, simple data structures, and mock datasets.
 */

// ============================================================================
// Constants & Configuration Defaults
// ============================================================================

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;
export const DEFAULT_DEBOUNCE_MS = 250;
export const DEFAULT_CACHE_TTL_MS = 60_000;
export const MILLISECONDS_PER_SECOND = 1_000;
export const SECONDS_PER_MINUTE = 60;
export const MINUTES_PER_HOUR = 60;
export const HOURS_PER_DAY = 24;

export const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  JPY: '¥',
  CAD: 'CA$',
  AUD: 'A$',
};

export const MONTH_SHORT_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export const WEEKDAY_SHORT_NAMES = [
  'Sun',
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
  'Sat',
] as const;

// ============================================================================
// Interfaces & Types
// ============================================================================

export interface PaginationParams {
  page: number;
  pageSize: number;
}

export interface PaginatedResult<T> {
  items: T[];
  totalItems: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface KeyValuePair<K = string, V = string> {
  key: K;
  value: V;
}

export interface DateRange {
  start: Date;
  end: Date;
}

export interface ValidationOutcome {
  valid: boolean;
  errors: string[];
}

export interface SampleCatalogItem {
  id: string;
  code: string;
  label: string;
  category: 'core' | 'extension' | 'theme' | 'tooling';
  weight: number;
  active: boolean;
  tags: string[];
}

export interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export type SortDirection = 'asc' | 'desc';

// ============================================================================
// Mock Datasets
// ============================================================================

export const SAMPLE_CATALOG_ITEMS: SampleCatalogItem[] = [
  {
    id: 'item-001',
    code: 'CORE-ALPHA',
    label: 'Alpha Core Module',
    category: 'core',
    weight: 10,
    active: true,
    tags: ['foundation', 'stable'],
  },
  {
    id: 'item-002',
    code: 'CORE-BETA',
    label: 'Beta Core Module',
    category: 'core',
    weight: 20,
    active: true,
    tags: ['foundation', 'runtime'],
  },
  {
    id: 'item-003',
    code: 'EXT-GAMMA',
    label: 'Gamma Extension',
    category: 'extension',
    weight: 15,
    active: true,
    tags: ['plugin', 'optional'],
  },
  {
    id: 'item-004',
    code: 'EXT-DELTA',
    label: 'Delta Extension',
    category: 'extension',
    weight: 25,
    active: false,
    tags: ['plugin', 'archived'],
  },
  {
    id: 'item-005',
    code: 'THM-LIGHT',
    label: 'Light Theme Preset',
    category: 'theme',
    weight: 5,
    active: true,
    tags: ['ui', 'appearance'],
  },
  {
    id: 'item-006',
    code: 'THM-DARK',
    label: 'Dark Theme Preset',
    category: 'theme',
    weight: 5,
    active: true,
    tags: ['ui', 'appearance'],
  },
  {
    id: 'item-007',
    code: 'TOOL-LINT',
    label: 'Static Analysis Helper',
    category: 'tooling',
    weight: 30,
    active: true,
    tags: ['dev', 'quality'],
  },
  {
    id: 'item-008',
    code: 'TOOL-FMT',
    label: 'Code Formatting Helper',
    category: 'tooling',
    weight: 12,
    active: true,
    tags: ['dev', 'style'],
  },
];

export const SAMPLE_KEY_VALUES: KeyValuePair<string, number>[] = [
  { key: 'alpha', value: 100 },
  { key: 'beta', value: 250 },
  { key: 'gamma', value: 75 },
  { key: 'delta', value: 420 },
  { key: 'epsilon', value: 180 },
];

// ============================================================================
// String Formatting & Manipulation Utilities
// ============================================================================

/**
 * Capitalizes the first character of a string and lowercases the remainder.
 */
export function capitalizeWord(input: string): string {
  const trimmed = input.trim();
  if (trimmed.length === 0) {
    return '';
  }
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
}

/**
 * Converts a phrase into Title Case.
 */
export function toTitleCase(input: string): string {
  return input
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0)
    .map(capitalizeWord)
    .join(' ');
}

/**
 * Converts an arbitrary string into a URL-friendly kebab-case slug.
 */
export function toKebabCase(input: string): string {
  return input
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
}

/**
 * Converts an arbitrary string into camelCase.
 */
export function toCamelCase(input: string): string {
  const parts = input
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .split(/\s+/)
    .filter((part) => part.length > 0);

  if (parts.length === 0) {
    return '';
  }

  return parts
    .map((part, index) => {
      const lower = part.toLowerCase();
      if (index === 0) {
        return lower;
      }
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join('');
}

/**
 * Converts an arbitrary string into snake_case.
 */
export function toSnakeCase(input: string): string {
  return input
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase();
}

/**
 * Truncates text to a maximum length and appends an ellipsis when shortened.
 */
export function truncateText(
  text: string,
  maxLength: number,
  suffix = '...'
): string {
  if (maxLength <= 0) {
    return '';
  }
  if (text.length <= maxLength) {
    return text;
  }
  if (maxLength <= suffix.length) {
    return suffix.slice(0, maxLength);
  }
  return text.slice(0, maxLength - suffix.length).trimEnd() + suffix;
}

/**
 * Pads a string on the left side until it reaches the desired length.
 */
export function padLeft(
  value: string | number,
  targetLength: number,
  padChar = '0'
): string {
  const raw = String(value);
  const char = padChar.length > 0 ? padChar.charAt(0) : ' ';
  if (raw.length >= targetLength) {
    return raw;
  }
  return char.repeat(targetLength - raw.length) + raw;
}

/**
 * Masks the middle characters of a string while keeping leading and trailing characters visible.
 */
export function maskSensitiveText(
  value: string,
  visibleStart = 2,
  visibleEnd = 2,
  maskChar = '*'
): string {
  if (value.length <= visibleStart + visibleEnd) {
    return maskChar.repeat(value.length);
  }
  const start = value.slice(0, Math.max(0, visibleStart));
  const end = visibleEnd > 0 ? value.slice(-visibleEnd) : '';
  const middleCount = value.length - start.length - end.length;
  return start + maskChar.repeat(Math.max(0, middleCount)) + end;
}

/**
 * Extracts uppercase initials from a full name.
 */
export function extractInitials(fullName: string, maxInitials = 2): string {
  if (maxInitials <= 0) {
    return '';
  }
  return fullName
    .trim()
    .split(/\s+/)
    .filter((segment) => segment.length > 0)
    .slice(0, maxInitials)
    .map((segment) => segment.charAt(0).toUpperCase())
    .join('');
}

// ============================================================================
// Number & Currency Formatting Utilities
// ============================================================================

/**
 * Clamps a numeric value between a minimum and maximum bound.
 */
export function clampNumber(value: number, min: number, max: number): number {
  if (min > max) {
    return value;
  }
  return Math.min(Math.max(value, min), max);
}

/**
 * Rounds a number to a specified number of decimal places.
 */
export function roundToDecimals(value: number, decimals = 2): number {
  const factor = Math.pow(10, Math.max(0, Math.floor(decimals)));
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/**
 * Calculates a percentage safely, returning 0 when the total is zero or negative.
 */
export function calculatePercentage(
  part: number,
  total: number,
  decimals = 1
): number {
  if (total <= 0) {
    return 0;
  }
  return roundToDecimals((part / total) * 100, decimals);
}

/**
 * Formats a numeric value as a currency string using known currency symbols.
 */
export function formatCurrencyAmount(
  amount: number,
  currencyCode = 'USD',
  decimals = 2
): string {
  const upperCode = currencyCode.toUpperCase();
  const symbol = CURRENCY_SYMBOLS[upperCode] ?? `${upperCode} `;
  const isNegative = amount < 0;
  const absoluteFormatted = Math.abs(roundToDecimals(amount, decimals)).toFixed(
    Math.max(0, decimals)
  );
  const [integerPart, fractionalPart] = absoluteFormatted.split('.');
  const withSeparators = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const combined =
    fractionalPart !== undefined
      ? `${withSeparators}.${fractionalPart}`
      : withSeparators;
  return isNegative ? `-${symbol}${combined}` : `${symbol}${combined}`;
}

/**
 * Formats large numbers into compact human-readable strings (e.g., 1.2K, 3.4M).
 */
export function formatCompactCount(count: number): string {
  const abs = Math.abs(count);
  const sign = count < 0 ? '-' : '';

  if (abs >= 1_000_000_000) {
    return `${sign}${roundToDecimals(abs / 1_000_000_000, 1)}B`;
  }
  if (abs >= 1_000_000) {
    return `${sign}${roundToDecimals(abs / 1_000_000, 1)}M`;
  }
  if (abs >= 1_000) {
    return `${sign}${roundToDecimals(abs / 1_000, 1)}K`;
  }
  return `${count}`;
}

/**
 * Formats byte sizes into human-readable units (B, KB, MB, GB).
 */
export function formatByteSize(bytes: number, decimals = 1): string {
  if (bytes <= 0) {
    return '0 B';
  }
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );
  const value = bytes / Math.pow(1024, exponent);
  return `${roundToDecimals(value, decimals)} ${units[exponent]}`;
}

// ============================================================================
// Date & Duration Helpers
// ============================================================================

/**
 * Formats a Date instance into YYYY-MM-DD format.
 */
export function formatIsoDateOnly(date: Date): string {
  const year = date.getFullYear();
  const month = padLeft(date.getMonth() + 1, 2);
  const day = padLeft(date.getDate(), 2);
  return `${year}-${month}-${day}`;
}

/**
 * Formats a Date instance into a readable label like "Mon, Jan 05, 2026".
 */
export function formatReadableDate(date: Date): string {
  const weekday = WEEKDAY_SHORT_NAMES[date.getDay()];
  const month = MONTH_SHORT_NAMES[date.getMonth()];
  const day = padLeft(date.getDate(), 2);
  const year = date.getFullYear();
  return `${weekday}, ${month} ${day}, ${year}`;
}

/**
 * Formats a duration in seconds into HH:MM:SS or MM:SS.
 */
export function formatDurationSeconds(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(
    safeSeconds / (SECONDS_PER_MINUTE * MINUTES_PER_HOUR)
  );
  const minutes = Math.floor(
    (safeSeconds % (SECONDS_PER_MINUTE * MINUTES_PER_HOUR)) /
      SECONDS_PER_MINUTE
  );
  const seconds = safeSeconds % SECONDS_PER_MINUTE;

  if (hours > 0) {
    return `${padLeft(hours, 2)}:${padLeft(minutes, 2)}:${padLeft(seconds, 2)}`;
  }
  return `${padLeft(minutes, 2)}:${padLeft(seconds, 2)}`;
}

/**
 * Checks whether a target date falls within a given DateRange (inclusive).
 */
export function isDateWithinRange(target: Date, range: DateRange): boolean {
  const targetTime = target.getTime();
  return (
    targetTime >= range.start.getTime() && targetTime <= range.end.getTime()
  );
}

/**
 * Returns a new Date offset by a specified number of days.
 */
export function addDaysToDate(date: Date, days: number): Date {
  const result = new Date(date.getTime());
  result.setDate(result.getDate() + days);
  return result;
}

/**
 * Computes the whole number of days between two dates.
 */
export function differenceInDays(start: Date, end: Date): number {
  const msPerDay =
    MILLISECONDS_PER_SECOND *
    SECONDS_PER_MINUTE *
    MINUTES_PER_HOUR *
    HOURS_PER_DAY;
  return Math.floor((end.getTime() - start.getTime()) / msPerDay);
}

// ============================================================================
// Collection & Array Helpers
// ============================================================================

/**
 * Splits an array into evenly sized chunks.
 */
export function chunkArray<T>(items: readonly T[], chunkSize: number): T[][] {
  if (chunkSize <= 0) {
    return [];
  }
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += chunkSize) {
    chunks.push(items.slice(i, i + chunkSize));
  }
  return chunks;
}

/**
 * Returns a new array containing only unique elements based on a key selector.
 */
export function uniqueBy<T, K>(
  items: readonly T[],
  keySelector: (item: T) => K
): T[] {
  const seen = new Set<K>();
  const result: T[] = [];

  for (const item of items) {
    const key = keySelector(item);
    if (!seen.has(key)) {
      seen.add(key);
      result.push(item);
    }
  }

  return result;
}

/**
 * Groups items into a record keyed by the result of keySelector.
 */
export function groupBy<T>(
  items: readonly T[],
  keySelector: (item: T) => string
): Record<string, T[]> {
  const groups: Record<string, T[]> = {};

  for (const item of items) {
    const key = keySelector(item);
    if (!groups[key]) {
      groups[key] = [];
    }
    groups[key].push(item);
  }

  return groups;
}

/**
 * Sorts an array without mutating the original array.
 */
export function sortBy<T>(
  items: readonly T[],
  selector: (item: T) => number | string,
  direction: SortDirection = 'asc'
): T[] {
  const copy = [...items];
  const multiplier = direction === 'asc' ? 1 : -1;

  copy.sort((a, b) => {
    const valueA = selector(a);
    const valueB = selector(b);

    if (valueA < valueB) {
      return -1 * multiplier;
    }
    if (valueA > valueB) {
      return 1 * multiplier;
    }
    return 0;
  });

  return copy;
}

/**
 * Paginates an array and returns metadata alongside the sliced items.
 */
export function paginateArray<T>(
  items: readonly T[],
  params: Partial<PaginationParams> = {}
): PaginatedResult<T> {
  const requestedSize = params.pageSize ?? DEFAULT_PAGE_SIZE;
  const pageSize = clampNumber(requestedSize, 1, MAX_PAGE_SIZE);
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = clampNumber(params.page ?? 1, 1, totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const sliced = items.slice(startIndex, startIndex + pageSize);

  return {
    items: sliced,
    totalItems,
    totalPages,
    currentPage,
    pageSize,
    hasNextPage: currentPage < totalPages,
    hasPreviousPage: currentPage > 1,
  };
}

/**
 * Computes the sum of numeric values extracted from an array of items.
 */
export function sumBy<T>(
  items: readonly T[],
  selector: (item: T) => number
): number {
  let total = 0;
  for (const item of items) {
    total += selector(item);
  }
  return total;
}

/**
 * Computes the arithmetic mean of numeric values extracted from an array.
 */
export function averageBy<T>(
  items: readonly T[],
  selector: (item: T) => number
): number {
  if (items.length === 0) {
    return 0;
  }
  return sumBy(items, selector) / items.length;
}

// ============================================================================
// Object & Record Helpers
// ============================================================================

/**
 * Picks a subset of keys from an object.
 */
export function pickKeys<T extends Record<string, unknown>, K extends keyof T>(
  source: T,
  keys: readonly K[]
): Pick<T, K> {
  const result = {} as Pick<T, K>;
  for (const key of keys) {
    if (key in source) {
      result[key] = source[key];
    }
  }
  return result;
}

// ============================================================================
// Validation Helpers
// ============================================================================

/**
 * Validates that a string is non-empty after trimming whitespace.
 */
export function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

/**
 * Checks whether a value is a finite number.
 */
export function isValidFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * Performs basic email format validation.
 */
export function isBasicEmailFormat(email: string): boolean {
  const trimmed = email.trim();
  if (trimmed.length < 5 || trimmed.length > 254) {
    return false;
  }
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

/**
 * Validates a SampleCatalogItem and returns structured validation errors.
 */
export function validateCatalogItem(
  item: Partial<SampleCatalogItem>
): ValidationOutcome {
  const errors: string[] = [];

  if (!isNonEmptyString(item.id)) {
    errors.push('Item id must be a non-empty string.');
  }
  if (!isNonEmptyString(item.code)) {
    errors.push('Item code must be a non-empty string.');
  }
  if (!isNonEmptyString(item.label)) {
    errors.push('Item label must be a non-empty string.');
  }
  if (!isValidFiniteNumber(item.weight) || item.weight < 0) {
    errors.push('Item weight must be a non-negative finite number.');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

// ============================================================================
// Basic Classes & Data Structures
// ============================================================================

/**
 * Simple in-memory key-value cache with time-to-live expiration.
 */
export class InMemoryTtlCache<T> {
  private readonly store = new Map<string, CacheEntry<T>>();
  private readonly defaultTtlMs: number;

  constructor(defaultTtlMs = DEFAULT_CACHE_TTL_MS) {
    this.defaultTtlMs = Math.max(1, defaultTtlMs);
  }

  /**
   * Stores a value under the given key with an optional custom TTL.
   */
  public set(key: string, value: T, ttlMs = this.defaultTtlMs): void {
    const expiresAt = Date.now() + Math.max(1, ttlMs);
    this.store.set(key, { value, expiresAt });
  }

  /**
   * Retrieves a non-expired value or undefined if missing or expired.
   */
  public get(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) {
      return undefined;
    }
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    return entry.value;
  }

  /**
   * Checks whether a valid, unexpired entry exists for the given key.
   */
  public has(key: string): boolean {
    return this.get(key) !== undefined;
  }

  /**
   * Deletes an entry by key.
   */
  public delete(key: string): boolean {
    return this.store.delete(key);
  }

  /**
   * Removes all expired entries from the store.
   */
  public pruneExpired(): number {
    const now = Date.now();
    let removed = 0;

    for (const [key, entry] of this.store.entries()) {
      if (now > entry.expiresAt) {
        this.store.delete(key);
        removed += 1;
      }
    }

    return removed;
  }

  /**
   * Clears all entries from the cache.
   */
  public clear(): void {
    this.store.clear();
  }

  /**
   * Returns the current number of stored entries (including expired ones until pruned).
   */
  public get size(): number {
    return this.store.size;
  }
}

// ============================================================================
// Catalog Filtering & Summary Helpers
// ============================================================================

/**
 * Filters active items from a SampleCatalogItem list.
 */
export function getActiveCatalogItems(
  items: readonly SampleCatalogItem[] = SAMPLE_CATALOG_ITEMS
): SampleCatalogItem[] {
  return items.filter((item) => item.active);
}
