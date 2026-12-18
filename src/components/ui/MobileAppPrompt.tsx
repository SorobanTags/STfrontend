'use client';

import { useEffect, useState } from 'react';
import { Smartphone, X } from 'lucide-react';

export const APP_PROMPT_STORAGE_KEY = 'sorobanlard-app-prompt-dismissed';

export interface MobileAppPromptProps {
  /** App Store listing URL. The iOS link is hidden when unset. */
  iosUrl?: string;
  /** Google Play listing URL. The Android link is hidden when unset. */
  androidUrl?: string;
}

/**
 * Dismissible banner that invites mobile visitors to download the app.
 * Renders nothing when neither store URL is configured, and is hidden on
 * viewports `md` and wider. Dismissal is remembered in localStorage.
 */
export function MobileAppPrompt({ iosUrl, androidUrl }: MobileAppPromptProps) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (!iosUrl && !androidUrl) return;
    if (window.localStorage.getItem(APP_PROMPT_STORAGE_KEY) === 'true') return;
    setIsVisible(true);
  }, [iosUrl, androidUrl]);

  if (!isVisible) return null;

  const handleDismiss = () => {
    window.localStorage.setItem(APP_PROMPT_STORAGE_KEY, 'true');
    setIsVisible(false);
  };

  return (
    <div
      role="region"
      aria-label="Download the SorobanLard app"
      className="flex items-center gap-3 border-b border-[#D5D2F6] bg-[#EEEDFE] px-4 py-3 text-[#26215C] md:hidden"
    >
      <Smartphone className="h-5 w-5 shrink-0 text-[#7F77DD]" aria-hidden="true" />
      <p className="flex-1 text-sm font-semibold leading-5">Get the SorobanLard app for a better mobile experience.</p>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {iosUrl ? (
          <a
            href={iosUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full bg-[#26215C] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#3A3480]"
          >
            App Store
          </a>
        ) : null}
        {androidUrl ? (
          <a
            href={androidUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full bg-[#26215C] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#3A3480]"
          >
            Google Play
          </a>
        ) : null}
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss app download prompt"
          className="rounded-full p-1.5 text-[#5A5578] transition hover:bg-white/60"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
