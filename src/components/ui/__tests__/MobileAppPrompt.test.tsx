import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MobileAppPrompt, APP_PROMPT_STORAGE_KEY } from '../MobileAppPrompt';

describe('MobileAppPrompt (Issue #268)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders nothing when no store URLs are configured', () => {
    render(<MobileAppPrompt />);
    expect(screen.queryByRole('region', { name: /download the sorobanlard app/i })).toBeNull();
  });

  it('shows store links for the configured URLs only', () => {
    render(<MobileAppPrompt iosUrl="https://apps.apple.com/app/x" />);
    expect(screen.getByRole('link', { name: 'App Store' })).toHaveAttribute(
      'href',
      'https://apps.apple.com/app/x'
    );
    expect(screen.queryByRole('link', { name: 'Google Play' })).toBeNull();
  });

  it('shows both links when both URLs are configured', () => {
    render(
      <MobileAppPrompt
        iosUrl="https://apps.apple.com/app/x"
        androidUrl="https://play.google.com/store/apps/details?id=x"
      />
    );
    expect(screen.getByRole('link', { name: 'App Store' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Google Play' })).toHaveAttribute('target', '_blank');
  });

  it('hides the prompt and remembers dismissal', () => {
    const { unmount } = render(<MobileAppPrompt androidUrl="https://play.google.com/x" />);
    fireEvent.click(screen.getByRole('button', { name: /dismiss app download prompt/i }));

    expect(screen.queryByRole('region')).toBeNull();
    expect(window.localStorage.getItem(APP_PROMPT_STORAGE_KEY)).toBe('true');

    unmount();
    render(<MobileAppPrompt androidUrl="https://play.google.com/x" />);
    expect(screen.queryByRole('region')).toBeNull();
  });
});
