'use client';

import { useCallback } from 'react';

export interface SkipLinkProps {
  /** Element id of the main content target. Defaults to `main-content`. */
  targetId?: string;
  /** Visible label of the link. */
  label?: string;
  className?: string;
}

/**
 * Skip navigation link — the first focusable element on the page so keyboard
 * and screen reader users can bypass the header/navigation and jump straight
 * to the main content region.
 */
export function SkipLink({
  targetId = 'main-content',
  label = 'Skip to main content',
  className = '',
}: SkipLinkProps) {
  const handleClick = useCallback(
    (event: React.MouseEvent<HTMLAnchorElement>) => {
      const target = document.getElementById(targetId);
      if (!target) return;
      // Move focus to the target so the next Tab continues inside main content.
      event.preventDefault();
      target.focus();
      target.scrollIntoView({ block: 'start' });
      if (typeof window !== 'undefined' && window.location.hash !== `#${targetId}`) {
        window.history.replaceState(null, '', `#${targetId}`);
      }
    },
    [targetId],
  );

  return (
    <a
      href={`#${targetId}`}
      onClick={handleClick}
      data-testid="skip-link"
      className={`sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-sorobanlard-primary focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${className}`.trim()}
    >
      {label}
    </a>
  );
}
