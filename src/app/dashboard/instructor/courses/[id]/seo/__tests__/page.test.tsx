import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { get, update, toastSuccess, toastError } = vi.hoisted(() => ({
  get: vi.fn(),
  update: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useParams: () => ({ id: 'course-1' }),
}));
vi.mock('@/lib/api/services', () => ({
  coursesApi: { get, update },
}));
vi.mock('@/components/ui/ToastProvider', () => ({
  useToastContext: () => ({ success: toastSuccess, error: toastError }),
}));

import InstructorCourseSeoPage from '../page';

const COURSE = {
  id: 'course-1',
  title: 'Introduction to Tailoring for Beginners',
  description: 'a'.repeat(140),
  category: 'Tailoring',
  thumbnailUrl: 'https://cdn.example.com/thumb.jpg',
  totalLessons: 12,
};

describe('InstructorCourseSeoPage', () => {
  beforeEach(() => {
    get.mockReset();
    update.mockReset();
    toastSuccess.mockReset();
    toastError.mockReset();
  });

  it('shows the SEO score and checklist for the loaded course', async () => {
    get.mockResolvedValue(COURSE);
    render(<InstructorCourseSeoPage />);

    expect(await screen.findByTestId('seo-score')).toHaveTextContent('100');
    expect(get).toHaveBeenCalledWith('course-1');
  });

  it('updates the live score as the description changes', async () => {
    get.mockResolvedValue(COURSE);
    render(<InstructorCourseSeoPage />);
    await screen.findByTestId('seo-score');

    fireEvent.change(screen.getByLabelText(/meta description/i), { target: { value: 'short' } });

    expect(screen.getByTestId('seo-score')).toHaveTextContent('80');
    expect(screen.getByText(/write 120–160 characters/i)).toBeInTheDocument();
  });

  it('saves trimmed title and description through coursesApi.update', async () => {
    get.mockResolvedValue(COURSE);
    update.mockResolvedValue({ ...COURSE, title: 'New Title For Tailors Course' });
    render(<InstructorCourseSeoPage />);
    await screen.findByTestId('seo-score');

    fireEvent.change(screen.getByLabelText(/course title/i), {
      target: { value: '  New Title For Tailors Course  ' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save seo details/i }));

    await waitFor(() =>
      expect(update).toHaveBeenCalledWith('course-1', {
        title: 'New Title For Tailors Course',
        description: 'a'.repeat(140),
      }),
    );
    expect(toastSuccess).toHaveBeenCalledTimes(1);
  });

  it('disables save when the title is cleared', async () => {
    get.mockResolvedValue(COURSE);
    render(<InstructorCourseSeoPage />);
    await screen.findByTestId('seo-score');

    fireEvent.change(screen.getByLabelText(/course title/i), { target: { value: '   ' } });

    expect(screen.getByRole('button', { name: /save seo details/i })).toBeDisabled();
  });

  it('reports a failed save without clearing the edits', async () => {
    get.mockResolvedValue(COURSE);
    update.mockRejectedValue(new Error('network'));
    render(<InstructorCourseSeoPage />);
    await screen.findByTestId('seo-score');

    fireEvent.change(screen.getByLabelText(/course title/i), {
      target: { value: 'Edited Title That Is Long Enough' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save seo details/i }));

    await waitFor(() => expect(toastError).toHaveBeenCalledTimes(1));
    expect(screen.getByLabelText(/course title/i)).toHaveValue('Edited Title That Is Long Enough');
  });
});
