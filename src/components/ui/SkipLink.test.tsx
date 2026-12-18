import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, beforeEach } from 'vitest';
import { SkipLink } from './SkipLink';

describe('SkipLink', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    window.history.replaceState(null, '', '/');
  });

  it('renders an accessible link to the main content target', () => {
    render(<SkipLink />);

    const link = screen.getByRole('link', { name: 'Skip to main content' });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('href', '#main-content');
    expect(link).toHaveClass('sr-only');
  });

  it('supports a custom target id and label', () => {
    render(<SkipLink targetId="content" label="Skip to content" />);

    const link = screen.getByRole('link', { name: 'Skip to content' });
    expect(link).toHaveAttribute('href', '#content');
  });

  it('moves focus to the main content target when activated', () => {
    const main = document.createElement('main');
    main.id = 'main-content';
    main.tabIndex = -1;
    document.body.appendChild(main);

    render(<SkipLink />);
    fireEvent.click(screen.getByRole('link', { name: 'Skip to main content' }));

    expect(document.activeElement).toBe(main);
    expect(window.location.hash).toBe('#main-content');
  });

  it('does not throw when the target is missing', () => {
    render(<SkipLink />);
    expect(() =>
      fireEvent.click(screen.getByRole('link', { name: 'Skip to main content' })),
    ).not.toThrow();
  });
});
