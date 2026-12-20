'use client';

import { useEffect } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  COURSE_DURATION_OPTIONS,
  COURSE_LEVELS,
  COURSE_PRICE_OPTIONS,
} from '@/lib/course-discovery';
import type { Category } from '@/types';

const RATINGS = [
  { label: '4.5 & up',   value: '4.5' },
  { label: '4.0 & up',   value: '4.0' },
  { label: '3.5 & up',   value: '3.5' },
];

interface Props {
  open:           boolean;
  onClose:        () => void;
  categories:     Category[];
  activeCategory: string;
  activeLevel:    string;
  activePrice:    string;
  activeRating?:   string;
  activeDuration?: string;
  onCategory:     (v: string) => void;
  onLevel:        (v: string) => void;
  onPrice:        (v: string) => void;
  onRating?:      (v: string) => void;
  onDuration?:    (v: string) => void;
  onClearAll:     () => void;
}

export function FilterSidebar({
  open, onClose, categories,
  activeCategory, activeLevel, activePrice,
  activeRating = '', activeDuration = '',
  onCategory, onLevel, onPrice, onRating, onDuration, onClearAll,
}: Props) {
  const activeCount = [
    activeCategory,
    activeLevel,
    activePrice,
    activeRating,
    activeDuration,
  ].filter(Boolean).length;

  const hasFilters = activeCount > 0;

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  const content = (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold text-ink-900">Filters</p>
          {activeCount > 0 && (
            <span
              className="inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1.5 rounded-full bg-saffron-500 text-white text-xs font-semibold"
              aria-label={`${activeCount} active ${activeCount === 1 ? 'filter' : 'filters'}`}
            >
              {activeCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {hasFilters && (
            <button
              type="button"
              onClick={onClearAll}
              className="text-xs text-saffron-600 font-medium hover:underline"
            >
              Clear all
            </button>
          )}
          {/* Close only on mobile */}
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-1 rounded-lg hover:bg-ink-50 text-ink-400"
            aria-label="Close filters"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Category */}
      <div className="mb-6">
        <p className="text-xs font-semibold text-ink-500 uppercase tracking-wide mb-2">
          Category
        </p>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => onCategory('')}
            aria-pressed={!activeCategory}
            className={cn(
              'w-full text-left px-3 py-2 rounded-xl text-sm transition-colors',
              !activeCategory
                ? 'bg-saffron-50 text-saffron-700 font-medium'
                : 'text-ink-600 hover:bg-ink-50',
            )}
          >
            All categories
          </button>
          {categories.map(c => (
            <button
              type="button"
              key={c.name}
              onClick={() => onCategory(c.name)}
              aria-pressed={activeCategory === c.name}
              className={cn(
                'w-full text-left px-3 py-2 rounded-xl text-sm transition-colors flex items-center justify-between',
                activeCategory === c.name
                  ? 'bg-saffron-50 text-saffron-700 font-medium'
                  : 'text-ink-600 hover:bg-ink-50',
              )}
            >
              <span>{c.name}</span>
              <span className="text-xs text-ink-400">{c.count}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Level */}
      <div className="mb-6">
        <p className="text-xs font-semibold text-ink-500 uppercase tracking-wide mb-2">
          Level
        </p>
        <div className="space-y-1">
          {COURSE_LEVELS.map(l => (
            <button
              type="button"
              key={l}
              onClick={() => onLevel(activeLevel === l ? '' : l)}
              aria-pressed={activeLevel === l}
              className={cn(
                'w-full text-left px-3 py-2 rounded-xl text-sm transition-colors',
                activeLevel === l
                  ? 'bg-saffron-50 text-saffron-700 font-medium'
                  : 'text-ink-600 hover:bg-ink-50',
              )}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      {/* Price */}
      <div className="mb-6">
        <p className="text-xs font-semibold text-ink-500 uppercase tracking-wide mb-2">
          Price
        </p>
        <div className="space-y-1">
          {COURSE_PRICE_OPTIONS.map(p => (
            <button
              type="button"
              key={p.value}
              onClick={() => onPrice(activePrice === p.value ? '' : p.value)}
              aria-pressed={activePrice === p.value}
              className={cn(
                'w-full text-left px-3 py-2 rounded-xl text-sm transition-colors',
                activePrice === p.value
                  ? 'bg-saffron-50 text-saffron-700 font-medium'
                  : 'text-ink-600 hover:bg-ink-50',
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Rating */}
      {onRating && (
        <div className="mb-6">
          <p className="text-xs font-semibold text-ink-500 uppercase tracking-wide mb-2">
            Rating
          </p>
          <div className="space-y-1">
            {RATINGS.map(r => (
              <button
                type="button"
                key={r.value}
                onClick={() => onRating(activeRating === r.value ? '' : r.value)}
                aria-pressed={activeRating === r.value}
                className={cn(
                  'w-full text-left px-3 py-2 rounded-xl text-sm transition-colors',
                  activeRating === r.value
                    ? 'bg-saffron-50 text-saffron-700 font-medium'
                    : 'text-ink-600 hover:bg-ink-50',
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Duration */}
      {onDuration && (
        <div className="mb-6">
          <p className="text-xs font-semibold text-ink-500 uppercase tracking-wide mb-2">
            Duration
          </p>
          <div className="space-y-1">
            {COURSE_DURATION_OPTIONS.map(d => (
              <button
                type="button"
                key={d.value}
                onClick={() => onDuration(activeDuration === d.value ? '' : d.value)}
                aria-pressed={activeDuration === d.value}
                className={cn(
                  'w-full text-left px-3 py-2 rounded-xl text-sm transition-colors',
                  activeDuration === d.value
                    ? 'bg-saffron-50 text-saffron-700 font-medium'
                    : 'text-ink-600 hover:bg-ink-50',
                )}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-56 flex-shrink-0">
        <div className="card p-4 sticky top-6">
          {content}
        </div>
      </aside>

      {/* Mobile drawer overlay */}
      {open && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <button
            type="button"
            aria-label="Close filters"
            className="absolute inset-0 bg-black/40"
            onClick={onClose}
          />
          {/* Drawer */}
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Course filters"
            className="relative w-72 bg-white h-full shadow-xl overflow-y-auto p-5 animate-slide-up"
          >
            {content}
          </div>
        </div>
      )}
    </>
  );
}