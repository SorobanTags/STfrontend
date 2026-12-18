'use client';

import { BookOpen } from 'lucide-react';
import { getCategoryMeta } from '@/lib/category-meta';

// Metadata now lives in @/lib/category-meta so server components can use it.
// Re-exported so existing imports from this module keep working.
export { CATEGORY_META, getCategoryMeta } from '@/lib/category-meta';
export type { CategoryMeta } from '@/lib/category-meta';

// ── Component ──────────────────────────────────────────────────────────────

interface CategoryHeroProps {
  slug: string;
  courseCount: number;
}

export function CategoryHero({ slug, courseCount }: CategoryHeroProps) {
  const meta = getCategoryMeta(slug);

  return (
    <section
      className={`bg-gradient-to-br ${meta.gradient} border-b border-ink-100`}
      aria-labelledby="category-hero-heading"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          {/* Icon bubble */}
          <div
            className="flex-shrink-0 w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/70 backdrop-blur-sm shadow-sm flex items-center justify-center text-4xl sm:text-5xl select-none"
            aria-hidden="true"
          >
            {meta.icon}
          </div>

          {/* Text */}
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold uppercase tracking-widest text-ink-400 mb-1">
              Category
            </p>
            <h1
              id="category-hero-heading"
              className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-ink-900 leading-tight"
            >
              {meta.name}
            </h1>
            <p className="mt-2 text-sm sm:text-base text-ink-600 max-w-2xl leading-relaxed">
              {meta.description}
            </p>

            {/* Course count badge */}
            <div className="mt-4 inline-flex items-center gap-2 bg-white/70 backdrop-blur-sm border border-white/80 rounded-full px-4 py-1.5 shadow-sm">
              <BookOpen className="w-3.5 h-3.5 text-sorobanlard-primary" aria-hidden="true" />
              <span className="text-xs font-semibold text-ink-700">
                {courseCount.toLocaleString()}{' '}
                {courseCount === 1 ? 'course' : 'courses'} available
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default CategoryHero;
