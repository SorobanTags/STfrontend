import { siteUrl } from '@/lib/seo';

export const REFERRAL_STORAGE_KEY = 'sorobanlard_referral_code';
/**
 * Origin of shared referral links. Follows NEXT_PUBLIC_SITE_URL like canonical
 * URLs do, so links created on preview/staging point at that environment
 * instead of production.
 */
export const REFERRAL_BASE_URL = siteUrl;

const REFERRAL_CODE_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

export function isValidReferralCode(code: unknown): code is string {
  return typeof code === 'string' && REFERRAL_CODE_PATTERN.test(code);
}

/** Public link a referrer shares. Lands on /ref/[code], which stores the code. */
export function buildReferralLink(code: string): string {
  return `${REFERRAL_BASE_URL}/ref/${encodeURIComponent(code)}`;
}

/**
 * Remembers the referral code that brought this browser to the site, so it can
 * be attached to the next enrollment. Invalid codes are ignored.
 */
export function storeReferralCode(code: string): boolean {
  if (!isValidReferralCode(code)) return false;
  try {
    localStorage.setItem(REFERRAL_STORAGE_KEY, code);
    return true;
  } catch {
    // Attribution is best-effort when storage is unavailable.
    return false;
  }
}

export function getStoredReferralCode(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    const code = localStorage.getItem(REFERRAL_STORAGE_KEY);
    return isValidReferralCode(code) ? code : undefined;
  } catch {
    return undefined;
  }
}

export function clearReferralCode(): void {
  try {
    localStorage.removeItem(REFERRAL_STORAGE_KEY);
  } catch {
    // Nothing to clear if storage is unavailable.
  }
}
