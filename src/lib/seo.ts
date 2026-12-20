import type { Metadata } from 'next';

/**
 * Public origin the site is served from. Every canonical/OG URL is built from this,
 * so set NEXT_PUBLIC_SITE_URL per environment (preview deploys, staging) to stop
 * canonicals from pointing at production.
 */
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://sorobanlard.com').replace(/\/+$/, '');

export const siteConfig = {
  name: 'SorobanLard',
  url: siteUrl,
  description:
    'Learn practical skills — tailoring, makeup, baking, photography and more. Africa\'s online vocational skills platform.',
  /** Optional; `twitter:site` is only emitted when the handle is configured. */
  twitterHandle: process.env.NEXT_PUBLIC_TWITTER_HANDLE,
};

/** Routes crawlers must never index. Shared by robots.ts and the sitemap. */
export const DISALLOWED_PATHS = [
  '/dashboard',
  '/notifications',
  '/auth',
  '/components-demo',
  '/api',
];

/** Static public routes, in sitemap priority order. */
export const PUBLIC_ROUTES: Array<{
  path: string;
  changeFrequency: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
  priority: number;
}> = [
    { path: '/', changeFrequency: 'daily', priority: 1 },
    { path: '/courses', changeFrequency: 'daily', priority: 0.9 },
    { path: '/categories', changeFrequency: 'weekly', priority: 0.8 },
    { path: '/pricing', changeFrequency: 'monthly', priority: 0.7 },
    { path: '/signup', changeFrequency: 'monthly', priority: 0.5 },
    { path: '/help', changeFrequency: 'monthly', priority: 0.5 },
    { path: '/login', changeFrequency: 'yearly', priority: 0.3 },
    { path: '/privacy', changeFrequency: 'yearly', priority: 0.3 },
  ];

/** The site favicon. Shared with the root layout because a page that sets
 * `icons` (see buildPaginatedMetadata) replaces the layout's `icons`. */
export const SITE_ICON = '/favicon.svg';

/**
 * rel="prev"/"next" links for page `currentPage` of `totalPages` (#95).
 * Page 1 has no prev, the last page no next, and nothing points past
 * `totalPages`. Page 1's URL is the bare base path.
 */
export function paginationLinks(
  basePath: string,
  currentPage: number,
  totalPages: number,
): Array<{ rel: 'prev' | 'next'; url: string }> {
  const last = Math.max(1, Math.floor(totalPages) || 1);
  const page = Math.min(Math.max(1, Math.floor(currentPage) || 1), last);
  const pageUrl = (n: number) => absoluteUrl(n === 1 ? basePath : `${basePath}?page=${n}`);
  const links: Array<{ rel: 'prev' | 'next'; url: string }> = [];
  if (page > 1) links.push({ rel: 'prev', url: pageUrl(page - 1) });
  if (page < last) links.push({ rel: 'next', url: pageUrl(page + 1) });
  return links;
}

export function absoluteUrl(path: string): string {
  const origin = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://sorobanlard.com').replace(/\/+$/, '');
  return `${origin}${path.startsWith('/') ? path : `/${path}`}`;
}

type PageSeo = {
  /** Page-level title; the root layout appends " | SorobanLard". */
  title?: string;
  description?: string;
  /** Path this page is canonically served from, e.g. `/courses`. */
  path: string;
  images?: string[];
  type?: 'website' | 'article';
  /** Emits `noindex, follow`: keep the page out of results but still crawl its links. */
  noIndex?: boolean;
  keywords?: string[];
  authors?: Array<{ name: string }>;
  publishedTime?: string;
  modifiedTime?: string;
};

/**
 * Builds the per-page metadata block: canonical, Open Graph and Twitter Card.
 * Open Graph titles are spelled out in full because the `%s | SorobanLard` template
 * only applies to the `<title>` tag, not to og:title / twitter:title.
 */
export function buildMetadata({
  title,
  description,
  path,
  images,
  type = 'website',
  noIndex = false,
  keywords,
  authors,
  publishedTime,
  modifiedTime,
}: PageSeo): Metadata {
  const url = absoluteUrl(path);
  const resolvedDescription = description ?? siteConfig.description;
  const socialTitle = title ? `${title} | ${siteConfig.name}` : siteConfig.name;

  return {
    ...(title ? { title } : {}),
    description: resolvedDescription,
    ...(keywords ? { keywords } : {}),
    ...(authors ? { authors } : {}),
    alternates: { canonical: url },
    openGraph: {
      type,
      url,
      siteName: siteConfig.name,
      title: socialTitle,
      description: resolvedDescription,
      locale: 'en_US',
      ...(images ? { images } : {}),
      ...(publishedTime ? { publishedTime } : {}),
      ...(modifiedTime ? { modifiedTime } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: socialTitle,
      description: resolvedDescription,
      ...(siteConfig.twitterHandle ? { site: siteConfig.twitterHandle } : {}),
      ...(images ? { images } : {}),
    },
    ...(noIndex ? { robots: { index: false, follow: true } } : {}),
  };
}

/**
 * Builds pagination-aware metadata for paginated listing pages.
 * Pages 2+ have their canonical pointing to page 1 to avoid duplicate content penalties.
 * Also includes rel="prev" and rel="next" link tags for SEO.
 */
export function buildPaginatedMetadata({
  title,
  description,
  basePath,
  currentPage,
  totalPages,
  images,
  type = 'website',
  canonicalPerPage = false,
}: {
  title?: string;
  description?: string;
  /** Base path without page parameter, e.g. '/courses' */
  basePath: string;
  currentPage: number;
  totalPages: number;
  images?: string[];
  type?: 'website' | 'article';
  /** Give each page its own canonical instead of page 1's (#91). */
  canonicalPerPage?: boolean;
}): Metadata {
  // By default every page canonicalises to page 1 (the bare path). With
  // `canonicalPerPage`, each page is its own canonical instead, clamped to the
  // real page range so invalid or out-of-range pages never get one (#91).
  const lastPage = Math.max(1, Math.floor(totalPages) || 1);
  const canonicalPage = canonicalPerPage
    ? Math.min(Math.max(1, Math.floor(currentPage) || 1), lastPage)
    : 1;
  const canonicalUrl = absoluteUrl(
    canonicalPage === 1 ? basePath : `${basePath}?page=${canonicalPage}`,
  );
  const resolvedDescription = description ?? siteConfig.description;
  const socialTitle = title ? `${title} | ${siteConfig.name}` : siteConfig.name;

  // Next 14's Metadata API has no prev/next field; `icons.other` renders
  // arbitrary <link rel> tags in <head>. It replaces the layout's `icons`, so
  // the favicon is repeated here.
  const links = paginationLinks(basePath, currentPage, totalPages);

  return {
    ...(title ? { title } : {}),
    description: resolvedDescription,
    alternates: {
      canonical: canonicalUrl,
    },
    icons: { icon: SITE_ICON, ...(links.length > 0 ? { other: links } : {}) },
    openGraph: {
      type,
      url: canonicalUrl,
      siteName: siteConfig.name,
      title: socialTitle,
      description: resolvedDescription,
      locale: 'en_US',
      ...(images ? { images } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: socialTitle,
      description: resolvedDescription,
      ...(siteConfig.twitterHandle ? { site: siteConfig.twitterHandle } : {}),
      ...(images ? { images } : {}),
    },
  };
}
