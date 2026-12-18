import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { describe, expect, it, beforeEach, vi } from 'vitest';
import { ThemeToggle } from '@/components/layout/ThemeToggle';

function mockMatchMedia(matches: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
}

describe('ThemeToggle', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    mockMatchMedia(false);
  });

  it('renders a toggle button and switches to dark mode', async () => {
    render(<ThemeToggle />);

    const button = await screen.findByRole('button', { name: 'Toggle theme' });
    expect(button).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(button);

    await waitFor(() => {
      expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    });
    expect(button).toHaveAttribute('aria-pressed', 'true');
  });

  it('persists the selected theme across sessions', async () => {
    const { unmount } = render(<ThemeToggle />);

    fireEvent.click(await screen.findByRole('button', { name: 'Toggle theme' }));

    await waitFor(() => {
      expect(localStorage.getItem('theme-preference')).toBe('dark');
      expect(localStorage.getItem('theme-preference-manual')).toBe('true');
    });

    unmount();
    document.documentElement.removeAttribute('data-theme');

    render(<ThemeToggle />);

    await waitFor(() => {
      expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    });
    expect(await screen.findByRole('button', { name: 'Toggle theme' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('falls back to the system preference when no manual choice is stored', async () => {
    mockMatchMedia(true);

    render(<ThemeToggle />);

    await waitFor(() => {
      expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    });
  });
});
