import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import NewCoursePage from '../page';
import { COURSE_DRAFT_STORAGE_KEY } from '@/lib/hooks/use-course-draft-autosave';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('next/link', () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a>,
}));
vi.mock('@/lib/api/services', () => ({
  coursesApi: { create: vi.fn(), submitForReview: vi.fn() },
  uploadsApi: {},
  lessonsApi: { createModule: vi.fn(), createLesson: vi.fn() },
}));
vi.mock('@/lib/hooks/use-auth-store', () => ({ useAuthStore: () => ({ address: 'GADDRESS' }) }));

function storeDraft(step: number, data: Record<string, unknown>) {
  localStorage.setItem(
    COURSE_DRAFT_STORAGE_KEY,
    JSON.stringify({ step, savedAt: Date.UTC(2026, 11, 1, 10, 0), data }),
  );
}

describe('NewCoursePage draft restore', () => {
  beforeEach(() => localStorage.clear());

  it('restores a saved draft after a reload instead of starting empty', async () => {
    storeDraft(1, {
      title: 'Advanced Pastry Techniques',
      subtitle: 'Laminated doughs from scratch',
      category: 'Baking',
      language: 'English',
      level: 'Advanced',
      sections: [],
      thumbnailUrl: '',
      promoVideoUrl: '',
      pricingType: 'free',
      price: '',
      discountedPrice: '',
    });

    render(<NewCoursePage />);

    await waitFor(() => expect(screen.getByLabelText(/course title/i)).toHaveValue('Advanced Pastry Techniques'));
    expect(screen.getByLabelText(/subtitle/i)).toHaveValue('Laminated doughs from scratch');
    expect(screen.getByText(/restored your draft/i)).toBeInTheDocument();
  });

  it('reopens the wizard on the step the draft was saved at', async () => {
    storeDraft(3, { title: 'Draft course', sections: [] });

    render(<NewCoursePage />);

    await waitFor(() => expect(screen.getByRole('heading', { level: 2, name: /media/i })).toBeInTheDocument());
  });

  it('lets the instructor discard the draft and start over', async () => {
    storeDraft(1, { title: 'Old idea', sections: [] });

    render(<NewCoursePage />);
    await waitFor(() => expect(screen.getByLabelText(/course title/i)).toHaveValue('Old idea'));

    fireEvent.click(screen.getByRole('button', { name: /start over/i }));

    expect(screen.getByLabelText(/course title/i)).toHaveValue('');
    expect(localStorage.getItem(COURSE_DRAFT_STORAGE_KEY)).toBeNull();
  });

  it('starts empty when there is no draft', () => {
    render(<NewCoursePage />);
    expect(screen.getByLabelText(/course title/i)).toHaveValue('');
    expect(screen.queryByText(/restored your draft/i)).not.toBeInTheDocument();
  });
});
