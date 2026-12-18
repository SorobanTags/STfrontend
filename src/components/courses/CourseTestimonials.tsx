import { Quote, Star } from 'lucide-react';
import type { CourseTestimonial } from '@/types';

interface CourseTestimonialsProps {
  testimonials: CourseTestimonial[];
}

/**
 * CourseTestimonials
 *
 * Student testimonials block for course detail pages. Renders nothing when
 * there are no testimonials, so courses without any show no empty heading.
 */
export function CourseTestimonials({ testimonials }: CourseTestimonialsProps) {
  if (testimonials.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="course-testimonials-heading" className="space-y-6">
      <h2
        id="course-testimonials-heading"
        className="font-display text-2xl font-bold text-ink-900"
      >
        What students say
      </h2>

      <ul className="grid gap-6 md:grid-cols-2">
        {testimonials.map((testimonial) => {
          const rating = Math.min(5, Math.max(0, Math.round(testimonial.rating)));

          return (
            <li
              key={testimonial.id}
              className="flex flex-col justify-between rounded-3xl border border-ink-100 bg-white p-6 shadow-sm"
            >
              <div>
                <div
                  className="flex items-center gap-1 text-amber-400"
                  aria-label={`${rating} out of 5 stars`}
                >
                  {Array.from({ length: rating }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-amber-400" aria-hidden="true" />
                  ))}
                </div>

                <Quote className="mt-4 h-8 w-8 text-saffron-200" aria-hidden="true" />

                <blockquote className="mt-2 text-sm leading-relaxed text-ink-700">
                  &quot;{testimonial.quote}&quot;
                </blockquote>
              </div>

              <div className="mt-6 flex items-center gap-3 border-t border-ink-100 pt-4">
                {testimonial.avatarUrl ? (
                  <img
                    src={testimonial.avatarUrl}
                    alt={`${testimonial.name} avatar`}
                    className="h-10 w-10 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-saffron-100 font-bold text-saffron-700"
                  >
                    {testimonial.name.charAt(0)}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink-900">{testimonial.name}</p>
                  <p className="text-xs text-ink-500">{testimonial.role}</p>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default CourseTestimonials;
