// ── Category metadata ──────────────────────────────────────────────────────
// Maps category slugs to display name, emoji icon, gradient colours, and
// a short description used as the hero sub-heading.
//
// Lives outside CategoryHero.tsx ('use client') so server components such as
// /categories can call getCategoryMeta() directly.
export interface CategoryMeta {
  name: string;
  icon: string;
  description: string;
  gradient: string; // Tailwind bg-gradient-to-br class pair
}

export const CATEGORY_META: Record<string, CategoryMeta> = {
  'tailoring': {
    name: 'Tailoring',
    icon: '🧵',
    description: 'Master the art of sewing, pattern-making, and garment construction from beginner to professional level.',
    gradient: 'from-purple-100 to-pink-100',
  },
  'baking': {
    name: 'Baking',
    icon: '🍰',
    description: 'From bread to celebration cakes — learn professional baking and pastry techniques at your own pace.',
    gradient: 'from-amber-100 to-orange-100',
  },
  'photography': {
    name: 'Photography',
    icon: '📷',
    description: 'Capture stunning images and build a photography business with guidance from working professionals.',
    gradient: 'from-sky-100 to-blue-100',
  },
  'makeup-artistry': {
    name: 'Makeup Artistry',
    icon: '💄',
    description: 'Learn bridal, editorial, and special-effects makeup from top-rated artists across Africa.',
    gradient: 'from-rose-100 to-pink-100',
  },
  'hairstyling': {
    name: 'Hairstyling',
    icon: '💇',
    description: 'Cut, colour, and style — comprehensive hair courses for salon professionals and home enthusiasts.',
    gradient: 'from-teal-100 to-emerald-100',
  },
  'nail-technology': {
    name: 'Nail Technology',
    icon: '💅',
    description: 'Nail art, gel extensions, and nail care business skills — everything you need to build a clientele.',
    gradient: 'from-fuchsia-100 to-purple-100',
  },
  'web-development': {
    name: 'Web Development',
    icon: '💻',
    description: 'Build modern websites and web apps from scratch with industry-standard tools and frameworks.',
    gradient: 'from-cyan-100 to-blue-100',
  },
  'business': {
    name: 'Business',
    icon: '💼',
    description: 'Grow your entrepreneurial skills with courses on finance, marketing, management, and strategy.',
    gradient: 'from-yellow-100 to-amber-100',
  },
  'culinary-arts': {
    name: 'Culinary Arts',
    icon: '👨‍🍳',
    description: 'Master cooking techniques, food styling, and kitchen management from expert chefs.',
    gradient: 'from-red-100 to-orange-100',
  },
  'fashion-design': {
    name: 'Fashion Design',
    icon: '👗',
    description: 'Design, sketch, and produce garments — from concept to finished collection.',
    gradient: 'from-violet-100 to-purple-100',
  },
};

/** Fallback meta for slugs not in the map above */
export function getCategoryMeta(slug: string): CategoryMeta {
  if (CATEGORY_META[slug]) return CATEGORY_META[slug];
  // Try matching by converting slug to title-case
  const name = slug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
  return {
    name,
    icon: '🎓',
    description: `Explore ${name} courses taught by expert instructors.`,
    gradient: 'from-sorobanlard-lilac to-saffron-100',
  };
}

/**
 * URL slug for a category name: lowercase, accents stripped, every run of
 * non-alphanumerics becomes one hyphen ("UI/UX Design" -> "ui-ux-design").
 * Used everywhere category links are built so they all agree (#202).
 */
export function categorySlug(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * The real category name for a slug, taken from the API's category list when
 * available. Title-casing the slug only works for simple names ("IT Support"
 * would become "It Support" and match no courses).
 */
export function resolveCategoryName(slug: string, categories: Array<{ name: string }> = []): string {
  const match = categories.find((category) => categorySlug(category.name) === slug);
  return match?.name ?? getCategoryMeta(slug).name;
}

