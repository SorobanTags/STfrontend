import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getCategoriesForSitemap } from '@/lib/api/server';
import { CATEGORY_META, getCategoryMeta } from '@/lib/category-meta';
import { buildMetadata } from '@/lib/seo';
import type { Category } from '@/types';

export const metadata: Metadata = buildMetadata({
  title: 'Course Categories',
  description:
    'Explore every SorobanLard course category, from tailoring and baking to photography, makeup artistry and business.',
  path: '/categories',
});

interface CategoryCard {
  slug: string;
  name: string;
  icon: string;
  description: string;
  /** null when the API is unavailable and we fall back to the static set. */
  count: number | null;
}

function toCategoryCards(categories: Category[]): CategoryCard[] {
  return categories.map((cat) => {
    const slug = cat.name.toLowerCase().replace(/\s+/g, '-');
    const meta = getCategoryMeta(slug);
    return { slug, name: cat.name, icon: meta.icon, description: meta.description, count: cat.count };
  });
}

function fallbackCategoryCards(): CategoryCard[] {
  return Object.entries(CATEGORY_META).map(([slug, meta]) => ({
    slug,
    name: meta.name,
    icon: meta.icon,
    description: meta.description,
    count: null,
  }));
}

export default async function CategoriesPage() {
  // Resolves to [] when the API is unreachable.
  const apiCategories = await getCategoriesForSitemap();
  const cards =
    apiCategories.length > 0 ? toCategoryCards(apiCategories) : fallbackCategoryCards();

  return (
    <div className="min-h-screen bg-ink-50">
      <header className="bg-white border-b border-ink-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <p className="text-xs font-semibold uppercase tracking-widest text-ink-400 mb-1">
            Browse by subject
          </p>
          <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-ink-900 leading-tight">
            Course categories
          </h1>
          <p className="mt-2 text-sm sm:text-base text-ink-600 max-w-2xl leading-relaxed">
            Pick a field to see its courses, or browse everything in{' '}
            <Link href="/courses" className="text-sorobanlard-primary hover:underline">
              all courses
            </Link>
            .
          </p>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {cards.length === 0 ? (
          <div className="card p-14 text-center">
            <p className="text-sm font-medium text-ink-700">No categories yet</p>
            <p className="text-xs text-ink-400 mt-1">Check back soon.</p>
          </div>
        ) : (
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {cards.map((cat) => (
              <li key={cat.slug}>
                <Link
                  href={`/categories/${cat.slug}`}
                  className="card p-5 flex items-start gap-4 hover:shadow-lifted transition-shadow group h-full"
                >
                  <span
                    className="flex-shrink-0 w-12 h-12 rounded-xl bg-sorobanlard-lilac flex items-center justify-center text-2xl select-none"
                    aria-hidden="true"
                  >
                    {cat.icon}
                  </span>

                  <div className="flex-1 min-w-0">
                    <h2 className="text-base font-semibold text-ink-900 group-hover:text-sorobanlard-primary transition-colors">
                      {cat.name}
                    </h2>
                    <p className="text-xs text-ink-500 mt-0.5 line-clamp-2">{cat.description}</p>
                    {cat.count != null && (
                      <p className="text-xs font-medium text-ink-600 mt-2">
                        {cat.count.toLocaleString()} {cat.count === 1 ? 'course' : 'courses'}
                      </p>
                    )}
                  </div>

                  <ArrowRight
                    className="flex-shrink-0 w-4 h-4 mt-1 text-ink-300 group-hover:text-sorobanlard-primary transition-colors"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
