'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';

export type Locale = 'en' | 'fr';

const translations = {
  en: {
    courses: 'Courses',
    browseCourses: 'Browse courses',
    checkout: 'Checkout',
    language: 'Language',
  },
  fr: {
    courses: 'Cours',
    browseCourses: 'Parcourir les cours',
    checkout: 'Paiement',
    language: 'Langue',
  },
} as const;

type TranslationKey = keyof typeof translations.en;

const LOCALE_STORAGE_KEY = 'sorobanlard.locale';

interface I18nContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: TranslationKey) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>('en');

  useEffect(() => {
    // Storage can be blocked (privacy settings, sandboxed iframes) and then
    // throws on access; fall back to the default locale instead of crashing.
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    } catch {
      saved = null;
    }
    if (saved === 'en' || saved === 'fr') setLocaleState(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // Not persisted when storage is unavailable; the switch still applies.
    }
  };

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      setLocale,
      t: (key) => translations[locale][key],
    }),
    [locale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) throw new Error('useI18n must be used within I18nProvider');
  return context;
}
