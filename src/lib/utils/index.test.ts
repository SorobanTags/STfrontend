import { describe, expect, it } from 'vitest';
import { formatCourseDuration, formatUsdc, usdcToStroops } from './index';

describe('usdcToStroops', () => {
  it('converts whole USDC amounts to stroops', () => {
    expect(usdcToStroops(1)).toBe(10_000_000n);
    expect(usdcToStroops('1')).toBe(10_000_000n);
    expect(usdcToStroops('0')).toBe(0n);
  });

  it('converts fractional USDC amounts to stroops', () => {
    expect(usdcToStroops('0.5')).toBe(5_000_000n);
    expect(usdcToStroops('1.25')).toBe(12_500_000n);
  });

  it('normalises empty whole parts', () => {
    expect(usdcToStroops('.5')).toBe(5_000_000n);
  });

  it('normalises empty fraction parts', () => {
    expect(usdcToStroops('1.')).toBe(10_000_000n);
  });

  it('throws for negative amounts', () => {
    expect(() => usdcToStroops('-1')).toThrow(Error);
    expect(() => usdcToStroops(-1)).toThrow(
      'usdcToStroops: amount must be a non-negative number'
    );
  });

  it('throws for non-numeric input', () => {
    expect(() => usdcToStroops('abc')).toThrow(Error);
    expect(() => usdcToStroops('1.2.3')).toThrow(Error);
    expect(() => usdcToStroops('')).toThrow(Error);
  });
});

describe('formatCourseDuration', () => {
  it('shows whole minutes under an hour, rounding partial minutes up', () => {
    expect(formatCourseDuration(0)).toBe('0 min');
    expect(formatCourseDuration(45 * 60)).toBe('45 min');
    expect(formatCourseDuration(59 * 60 + 1)).toBe('60 min');
  });

  it('shows hours and minutes at or above an hour', () => {
    expect(formatCourseDuration(60 * 60)).toBe('1h 0m');
    expect(formatCourseDuration(2 * 3600 + 5 * 60)).toBe('2h 5m');
  });
});

describe('formatUsdc', () => {
  it('formats numbers and numeric strings to two decimals', () => {
    expect(formatUsdc(35)).toBe('$35.00');
    expect(formatUsdc('19.9')).toBe('$19.90');
    expect(formatUsdc(0)).toBe('$0.00');
  });

  it('rounds half-cents up instead of down', () => {
    expect(formatUsdc(1.005)).toBe('$1.01');
    expect(formatUsdc(0.1 + 0.2)).toBe('$0.30');
  });

  it('shows a placeholder instead of $NaN for missing or invalid prices', () => {
    expect(formatUsdc(undefined)).toBe('—');
    expect(formatUsdc(null)).toBe('—');
    expect(formatUsdc('')).toBe('—');
    expect(formatUsdc('abc')).toBe('—');
    expect(formatUsdc(Number.NaN)).toBe('—');
  });

  it('puts the minus sign before the currency symbol and never shows -$0.00', () => {
    expect(formatUsdc(-5)).toBe('-$5.00');
    expect(formatUsdc(-0.001)).toBe('$0.00');
  });
});
