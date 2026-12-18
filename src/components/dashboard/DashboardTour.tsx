'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';

export const TOUR_COMPLETED_KEY = 'sorobanlard_tour_completed';

export interface TourStep {
  id: string;
  title: string;
  description: string;
  /** CSS selector of the element to highlight. Omit for a centered step. */
  target?: string;
}

export const DASHBOARD_TOUR_STEPS: TourStep[] = [
  {
    id: 'welcome',
    title: 'Take a quick tour',
    description: 'A short look at where everything lives on your dashboard.',
  },
  {
    id: 'continue-learning',
    title: 'Continue learning',
    description: 'Pick up any course right where you left off.',
    target: '[data-tour="continue-learning"]',
  },
  {
    id: 'recommended',
    title: 'Recommended for you',
    description: 'Discover new courses picked for your interests.',
    target: '[data-tour="recommended"]',
  },
  {
    id: 'stats',
    title: 'Your progress',
    description: 'Track your courses, completions and certificates at a glance.',
    target: '[data-tour="stats"]',
  },
  {
    id: 'browse',
    title: 'Browse the catalogue',
    description: 'Explore every course on SorobanLard anytime.',
    target: '[data-tour="browse"]',
  },
];

interface DashboardTourProps {
  /** Set to true to start the tour. It is skipped if the user has already completed it. */
  active: boolean;
  onComplete?: () => void;
}

export function DashboardTour({ active, onComplete }: DashboardTourProps) {
  const [visible, setVisible] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);

  const step = DASHBOARD_TOUR_STEPS[stepIndex];
  const isLast = stepIndex === DASHBOARD_TOUR_STEPS.length - 1;

  useEffect(() => {
    if (active && !localStorage.getItem(TOUR_COMPLETED_KEY)) {
      setStepIndex(0);
      setVisible(true);
    }
  }, [active]);

  const finish = useCallback(() => {
    localStorage.setItem(TOUR_COMPLETED_KEY, 'true');
    setVisible(false);
    onComplete?.();
  }, [onComplete]);

  const measure = useCallback(() => {
    const target = step?.target ? document.querySelector(step.target) : null;
    if (!target) {
      setRect(null);
      return;
    }
    const r = target.getBoundingClientRect();
    // Hidden elements (e.g. display: none on mobile) measure as 0x0; fall back to a centered step.
    setRect(r.width && r.height ? r : null);
  }, [step]);

  // Scroll the current target into view and keep the highlight aligned with it.
  useEffect(() => {
    if (!visible) return;
    const target = step?.target ? document.querySelector(step.target) : null;
    target?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    measure();

    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [visible, step, measure]);

  useEffect(() => {
    if (!visible) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finish();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visible, finish]);

  if (!visible || !step) return null;

  const handleNext = () => {
    if (isLast) {
      finish();
    } else {
      setStepIndex((i) => i + 1);
    }
  };

  const highlightStyle = rect
    ? {
        top: rect.top - 8,
        left: rect.left - 8,
        width: rect.width + 16,
        height: rect.height + 16,
        boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.5)',
      }
    : undefined;

  return (
    <div className="fixed inset-0 z-50">
      {rect ? (
        <div
          data-testid="tour-highlight"
          className="fixed rounded-xl ring-2 ring-sorobanlard-primary pointer-events-none transition-all duration-300"
          style={highlightStyle}
        />
      ) : (
        <div className="fixed inset-0 bg-black/50" />
      )}

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="dashboard-tour-title"
        className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-6 shadow-2xl"
      >
        <p className="text-xs text-ink-500 mb-1">
          Step {stepIndex + 1} of {DASHBOARD_TOUR_STEPS.length}
        </p>
        <h2 id="dashboard-tour-title" className="font-display text-xl font-bold text-ink-900">
          {step.title}
        </h2>
        <p className="text-sm text-ink-600 mt-2">{step.description}</p>

        <div className="flex items-center gap-3 mt-6">
          <button
            type="button"
            onClick={finish}
            className="flex-1 px-4 py-2 text-sm font-medium text-ink-600 hover:bg-ink-100 rounded-lg transition-colors"
          >
            Skip tour
          </button>
          <Button onClick={handleNext} className="flex-1">
            {isLast ? 'Finish' : 'Next'}
          </Button>
        </div>
      </div>
    </div>
  );
}
