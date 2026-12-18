import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { CourseTestimonials } from './CourseTestimonials';
import type { CourseTestimonial } from '@/types';

const testimonials: CourseTestimonial[] = [
  {
    id: 't1',
    name: 'Amina Bello',
    role: 'Tailor, Lagos',
    quote: 'The step-by-step lessons helped me open my own studio.',
    rating: 5,
  },
  {
    id: 't2',
    name: 'Kemi Adebayo',
    role: 'Makeup Artist',
    quote: 'Clear, practical and easy to follow.',
    rating: 4,
    avatarUrl: 'https://example.com/kemi.jpg',
  },
];

describe('CourseTestimonials', () => {
  it('renders nothing when there are no testimonials', () => {
    const { container } = render(<CourseTestimonials testimonials={[]} />);

    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByRole('heading', { name: 'What students say' })).not.toBeInTheDocument();
  });

  it('renders a labelled section with each testimonial', () => {
    render(<CourseTestimonials testimonials={testimonials} />);

    expect(
      screen.getByRole('region', { name: 'What students say' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('"The step-by-step lessons helped me open my own studio."', {
        exact: false,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText('Amina Bello')).toBeInTheDocument();
    expect(screen.getByText('Tailor, Lagos')).toBeInTheDocument();
    expect(screen.getByText('Kemi Adebayo')).toBeInTheDocument();
  });

  it('shows the star rating as an accessible label', () => {
    render(<CourseTestimonials testimonials={testimonials} />);

    expect(screen.getByLabelText('5 out of 5 stars')).toBeInTheDocument();
    expect(screen.getByLabelText('4 out of 5 stars')).toBeInTheDocument();
  });

  it('uses the avatar image when provided and initials otherwise', () => {
    render(<CourseTestimonials testimonials={testimonials} />);

    expect(screen.getByRole('img', { name: 'Kemi Adebayo avatar' })).toHaveAttribute(
      'src',
      'https://example.com/kemi.jpg',
    );
    expect(screen.queryByRole('img', { name: 'Amina Bello avatar' })).not.toBeInTheDocument();
  });
});
