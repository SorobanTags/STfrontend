import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  REFERRAL_STORAGE_KEY,
  buildReferralLink,
  clearReferralCode,
  getStoredReferralCode,
  isValidReferralCode,
  storeReferralCode,
} from './referral';

describe('isValidReferralCode', () => {
  it('accepts letters, digits, underscores and hyphens up to 64 chars', () => {
    expect(isValidReferralCode('ada_01-x')).toBe(true);
    expect(isValidReferralCode('a'.repeat(64))).toBe(true);
  });

  it('rejects empty, overlong, non-string and unsafe values', () => {
    expect(isValidReferralCode('')).toBe(false);
    expect(isValidReferralCode('a'.repeat(65))).toBe(false);
    expect(isValidReferralCode('bad code')).toBe(false);
    expect(isValidReferralCode('../admin')).toBe(false);
    expect(isValidReferralCode(null)).toBe(false);
    expect(isValidReferralCode(undefined)).toBe(false);
  });
});

describe('buildReferralLink', () => {
  it('points at the /ref landing route', () => {
    expect(buildReferralLink('ada01')).toBe('https://sorobanlard.com/ref/ada01');
  });
});

describe('referral storage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('stores a valid code and returns it', () => {
    expect(storeReferralCode('ada01')).toBe(true);
    expect(localStorage.getItem(REFERRAL_STORAGE_KEY)).toBe('ada01');
    expect(getStoredReferralCode()).toBe('ada01');
  });

  it('ignores invalid codes and keeps any previously stored code', () => {
    storeReferralCode('ada01');
    expect(storeReferralCode('<script>')).toBe(false);
    expect(getStoredReferralCode()).toBe('ada01');
  });

  it('ignores a tampered stored value', () => {
    localStorage.setItem(REFERRAL_STORAGE_KEY, 'not valid!');
    expect(getStoredReferralCode()).toBeUndefined();
  });

  it('clears the stored code', () => {
    storeReferralCode('ada01');
    clearReferralCode();
    expect(getStoredReferralCode()).toBeUndefined();
  });
});

describe('buildReferralLink site URL', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('uses NEXT_PUBLIC_SITE_URL so preview and staging links stay in that environment', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://staging.sorobanlard.com/');
    vi.resetModules();
    const { buildReferralLink: build } = await import('./referral');

    expect(build('ada01')).toBe('https://staging.sorobanlard.com/ref/ada01');
  });
});
