import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { DashboardTour, DASHBOARD_TOUR_STEPS, TOUR_COMPLETED_KEY } from './DashboardTour';

describe('DashboardTour', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders nothing when not active', () => {
    render(<DashboardTour active={false} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders nothing when the tour was already completed', () => {
    localStorage.setItem(TOUR_COMPLETED_KEY, 'true');
    render(<DashboardTour active={true} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('starts at the first step and advances on Next', () => {
    render(<DashboardTour active={true} />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(DASHBOARD_TOUR_STEPS[0].title)).toBeInTheDocument();
    expect(screen.getByText(`Step 1 of ${DASHBOARD_TOUR_STEPS.length}`)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));

    expect(screen.getByText(DASHBOARD_TOUR_STEPS[1].title)).toBeInTheDocument();
    expect(screen.getByText(`Step 2 of ${DASHBOARD_TOUR_STEPS.length}`)).toBeInTheDocument();
  });

  it('finishes on the last step, stores completion and calls onComplete', () => {
    const onComplete = vi.fn();
    render(<DashboardTour active={true} onComplete={onComplete} />);

    for (let i = 0; i < DASHBOARD_TOUR_STEPS.length - 1; i++) {
      fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Finish' }));

    expect(localStorage.getItem(TOUR_COMPLETED_KEY)).toBe('true');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('can be skipped at any step and stores completion', () => {
    const onComplete = vi.fn();
    render(<DashboardTour active={true} onComplete={onComplete} />);

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(screen.getByRole('button', { name: 'Skip tour' }));

    expect(localStorage.getItem(TOUR_COMPLETED_KEY)).toBe('true');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('closes on Escape', () => {
    render(<DashboardTour active={true} />);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(localStorage.getItem(TOUR_COMPLETED_KEY)).toBe('true');
  });

  it('shows a centered step when the target element is missing', () => {
    render(<DashboardTour active={true} />);
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    // Step 2 targets [data-tour="continue-learning"], which is not in the DOM here.
    expect(screen.queryByTestId('tour-highlight')).not.toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
