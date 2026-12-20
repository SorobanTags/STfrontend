'use client';

import { memo, useId, useRef, useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Clock, Heart, Star, Users } from 'lucide-react';
import {
  cn, formatCourseDuration, formatUsdc, levelChip,
} from '@/lib/utils';
import { useIsWishlisted, useWishlistStore } from '@/lib/hooks/use-wishlist-store';
import { useCompareStore } from '@/lib/hooks/use-compare-store';
import { useHoverPrefetch } from '@/lib/hooks/useHoverPrefetch';
import type { Course } from '@/types';

// A 1×1 purple-toned blurred placeholder encoded as a base64 data URL.
// Used as the blur placeholder while the real image loads.
const BLUR_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAADCAYAAAC09K7GAAAAHklEQVQI12NgYGD4z8BQDwAEgAF/QualIQAAAABJRU5ErkJggg==';

const DEFAULT_IMAGE_SIZES =
  '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw';

type BadgeVariant = 'bestseller' | 'new' | 'hot';

const BADGE_STYLES: Record<BadgeVariant, string> = {
  bestseller: 'bg-sorobanlard-lilac text-sorobanlard-deep',
  new:        'bg-sorobanlard-lilac text-sorobanlard-deep',
  hot:        'bg-orange-100 text-orange-700',
};

interface Props {
  course: Course;
  href?: string;
  showProgress?: number;
  priority?: boolean;
  freeCta?: boolean;
  /** Responsive `sizes` hint forwarded to the thumbnail image. */
  imageSizes?: string;
}

function CourseCardComponent({
  course,
  href,
  showProgress,
  priority = false,
  freeCta = false,
  imageSizes,
}: Props) {
  const dest = href ?? `/dashboard/courses/${course.id}`;
  const duration = formatCourseDuration(course.totalDuration ?? 0);
  const compareId = useId();

  // Warm the router cache for the course page once the pointer has rested
  // on the card for 200ms (skipped on touch devices, cancelled on early exit).
  const hoverPrefetch = useHoverPrefetch(dest);

  const isWishlisted  = useIsWishlisted(course.id);
  const toggleWishlistId = useWishlistStore((state) => state.toggle);
  const isComparing = useCompareStore((state) => state.isComparing(course.id));
  const addToCompare = useCompareStore((state) => state.add);
  const removeFromCompare = useCompareStore((state) => state.remove);
  const compareCount = useCompareStore((state) => state.courses.length);
  const [isHovered, setIsHovered]     = useState(false);
  const [showPreview, setShowPreview]  = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const badge        = course.badge as BadgeVariant | undefined;
  const rating       = course.rating != null ? Math.min(5, Math.max(0, course.rating)) : null;
  const reviewCount  = course.reviewCount ?? 0;
  const studentCount = course.totalEnrollments ?? course._count?.enrollments ?? 0;
  const hasDiscount  = course.originalPrice != null && course.originalPrice > course.price;
  const discountPct  = hasDiscount ? Math.round((1 - course.price / course.originalPrice!) * 100) : 0;
  const compareDisabled = !isComparing && compareCount >= 3;

  function handleMouseEnter() {
    setIsHovered(true);
    hoverPrefetch.onMouseEnter();
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setShowPreview(true), 200);
  }

  function handleMouseLeave() {
    setIsHovered(false);
    setShowPreview(false);
    hoverPrefetch.onMouseLeave();
    if (timeoutRef.current) { clearTimeout(timeoutRef.current); timeoutRef.current = null; }
  }

  function toggleWishlist() {
    toggleWishlistId(course.id);
  }

  function toggleCompare(e: React.ChangeEvent<HTMLInputElement>) {
    e.stopPropagation();
    if (isComparing) {
      removeFromCompare(course.id);
    } else {
      addToCompare(course);
    }
  }

  useEffect(() => {
    return () => { if (timeoutRef.current) clearTimeout(timeoutRef.current); };
  }, []);

  return (
    <div className="group relative">
      <article
        className={cn(
          'card relative overflow-hidden transition-all duration-200',
          isHovered && 'shadow-lifted -translate-y-0.5',
        )}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        {/* ── Thumbnail ── */}
        <div className="relative aspect-video bg-gradient-to-br from-saffron-100 to-saffron-200 overflow-hidden">
          {course.thumbnailUrl ? (
            <Image
              src={course.thumbnailUrl}
              alt={`${course.title} course thumbnail`}
              fill
              sizes={imageSizes ?? DEFAULT_IMAGE_SIZES}
              className="object-cover group-hover:scale-105 transition-transform duration-300"
              priority={priority}
              placeholder="blur"
              blurDataURL={BLUR_DATA_URL}
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-4xl">
                {course.category === 'Tailoring'       ? '🧵' :
                 course.category === 'Baking'          ? '🍰' :
                 course.category === 'Photography'     ? '📷' :
                 course.category === 'Makeup Artistry' ? '💄' :
                 course.category === 'Hairstyling'     ? '💇' :
                 course.category === 'Nail Technology' ? '💅' : '🎓'}
              </span>
            </div>
          )}

          {/* Badge — top-left */}
          {badge && BADGE_STYLES[badge] && (
            <span className={cn(
              'absolute top-2.5 left-2.5 px-2.5 py-1 text-xs font-semibold rounded-full capitalize',
              BADGE_STYLES[badge],
            )}>
              {badge}
            </span>
          )}

          {/* Level chip (fallback when no badge) */}
          {!badge && (
            <div className="absolute top-2.5 left-2.5">
              <span className={levelChip(course.level)}>{course.level}</span>
            </div>
          )}

          {/* Wishlist heart — top-right */}
          <button
            type="button"
            onClick={toggleWishlist}
            aria-pressed={isWishlisted}
            aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className="absolute top-2.5 right-2.5 z-10 p-1.5 rounded-full bg-white/90 hover:bg-white shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-sorobanlard-primary"
          >
            <Heart
              className={cn(
                'w-4 h-4 transition-colors',
                isWishlisted ? 'fill-rose-500 text-rose-500' : 'text-gray-400',
              )}
            />
          </button>

          {/* Preview video overlay */}
          {course.previewVideoUrl && (
            <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
              <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center">
                <div className="w-0 h-0 border-t-[6px] border-t-transparent border-b-[6px] border-b-transparent border-l-[10px] border-l-ink-800 ml-1" />
              </div>
            </div>
          )}
        </div>

        {/* ── Content ── */}
        <div className="p-4">
          <p className="text-xs text-saffron-600 font-medium mb-1">{course.category}</p>
          <h3 className="text-sm font-semibold text-ink-900 mb-2 line-clamp-2 leading-snug">
            {/* Stretched link keeps the whole card clickable without nesting buttons in an anchor. */}
            <Link
              href={dest}
              className="line-clamp-2 rounded-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-sorobanlard-primary after:absolute after:inset-0"
            >
              {course.title}
            </Link>
          </h3>
          <p className="text-xs text-ink-500 mb-3 truncate">
            {course.instructor?.name ?? 'SorobanLard Instructor'}
          </p>

          {/* Star rating + review count */}
          {rating !== null && (
            <div className="flex items-center gap-1.5 mb-3">
              <div className="flex items-center gap-0.5" aria-label={`${rating.toFixed(1)} out of 5 stars`}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={cn(
                      'w-3.5 h-3.5',
                      star <= Math.round(rating)
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-gray-200',
                    )}
                    aria-hidden="true"
                  />
                ))}
              </div>
              <span className="text-xs font-semibold text-ink-700">{rating.toFixed(1)}</span>
              <span className="text-xs text-ink-400">({reviewCount.toLocaleString()})</span>
            </div>
          )}

          {/* Duration + students */}
          <div className="flex items-center gap-3 text-xs text-ink-500 mb-3">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              {duration}
            </span>
            {studentCount > 0 && (
              <span className="flex items-center gap-1">
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
                {studentCount.toLocaleString()}
              </span>
            )}
          </div>

          {/* Progress bar (enrolled view) */}
          {showProgress !== undefined && (
            <div className="mb-3">
              <div
                className="progress-bar"
                role="progressbar"
                aria-label="Course progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={showProgress}
              >
                <div className="progress-fill" style={{ width: `${showProgress}%` }} />
              </div>
              <p className="text-[10px] text-ink-400 mt-1">{showProgress}% complete</p>
            </div>
          )}

          {/* Price / free enrollment CTA */}
          <div className="pt-3 border-t border-ink-100">
            {freeCta ? (
              <span className="block w-full rounded-lg bg-sorobanlard-primary px-4 py-2.5 text-center text-sm font-semibold text-white transition-colors group-hover:bg-sorobanlard-primary/90">
                Enroll Free
              </span>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-baseline gap-2">
                  <span className="text-base font-bold text-ink-900">
                    {course.price === 0 ? 'Free' : formatUsdc(course.price)}
                  </span>
                  {hasDiscount && (
                    <>
                      <span className="text-xs text-ink-400 line-through">
                        {formatUsdc(course.originalPrice!)}
                      </span>
                      <span className="text-xs font-semibold text-rose-600">
                        -{discountPct}%
                      </span>
                    </>
                  )}
                </div>
                {course.status === 'ACTIVE' && (
                  <span className="text-xs font-medium text-saffron-600 bg-saffron-50 px-2 py-0.5 rounded-lg whitespace-nowrap">
                    Enroll now
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Compare checkbox */}
          <div className="flex items-center gap-2 pt-3 mt-3 border-t border-ink-100 relative z-10">
            <input
              type="checkbox"
              id={compareId}
              checked={isComparing}
              onChange={toggleCompare}
              disabled={compareDisabled}
              aria-label={`Compare ${course.title}`}
              className="w-4 h-4 rounded border-ink-300 text-saffron-600 focus:ring-2 focus:ring-saffron-500 focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed"
            />
            <label
              htmlFor={compareId}
              className={cn(
                'text-xs text-ink-600 select-none cursor-pointer',
                compareDisabled && 'opacity-50 cursor-not-allowed',
              )}
            >
              Compare
            </label>
          </div>
        </div>
      </article>

      {/* ── Quick-preview tooltip ── */}
      {showPreview && course.description && (
        <div className="absolute left-0 right-0 top-full mt-2 p-3 bg-white rounded-lg shadow-lg border border-ink-100 z-20 animate-slide-up">
          <p className="text-sm text-ink-700 leading-relaxed line-clamp-3">
            {course.description}
          </p>
          <div className="flex items-center gap-3 mt-2 text-xs text-ink-400">
            <span>{duration}</span>
            {course.totalLessons > 0 && <span>{course.totalLessons} lessons</span>}
            <span className="capitalize">{course.level}</span>
          </div>
        </div>
      )}
    </div>
  );
}

// Memoize so that filter/search state changes in the parent CourseBrowser
// (which re-renders the grid) do not re-render every card. Cards only
// re-render when their own props change; per-card store subscriptions
// (wishlist/compare) still trigger updates for the affected card only.
export const CourseCard = memo(CourseCardComponent);
