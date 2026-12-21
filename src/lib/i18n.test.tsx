import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { I18nProvider, useI18n } from './i18n';

function Harness() {
  const { locale, setLocale, t } = useI18n();
  return (
    <div>
      <span>{locale}</span>
      <span>{t('courses')}</span>
      <button onClick={() => setLocale(locale === 'en' ? 'fr' : 'en')}>Switch</button>
    </div>
  );
}

describe('I18nProvider', () => {
  beforeEach(() => localStorage.clear());

  it('ships English and switches to French', () => {
    render(
      <I18nProvider>
        <Harness />
      </I18nProvider>,
    );

    expect(screen.getByText('en')).toBeInTheDocument();
    expect(screen.getByText('Courses')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Switch'));
    expect(screen.getByText('fr')).toBeInTheDocument();
    expect(screen.getByText('Cours')).toBeInTheDocument();
  });

  it('persists locale selection', () => {
    render(
      <I18nProvider>
        <Harness />
      </I18nProvider>,
    );
    fireEvent.click(screen.getByText('Switch'));
    expect(localStorage.getItem('sorobanlard.locale')).toBe('fr');
  });

  it('keeps working when browser storage is blocked', () => {
    const original = globalThis.localStorage;
    const blocked = {
      getItem: () => {
        throw new DOMException('Access denied', 'SecurityError');
      },
      setItem: () => {
        throw new DOMException('Access denied', 'SecurityError');
      },
      removeItem: () => undefined,
      clear: () => undefined,
      key: () => null,
      length: 0,
    } as unknown as Storage;
    Object.defineProperty(globalThis, 'localStorage', { value: blocked, configurable: true, writable: true });
    try {
      render(
        <I18nProvider>
          <Harness />
        </I18nProvider>,
      );

      expect(screen.getByText('en')).toBeInTheDocument();
      fireEvent.click(screen.getByText('Switch'));
      expect(screen.getByText('fr')).toBeInTheDocument();
      expect(screen.getByText('Cours')).toBeInTheDocument();
    } finally {
      Object.defineProperty(globalThis, 'localStorage', { value: original, configurable: true, writable: true });
    }
  });
});
