import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ContactPage from '../page';
import { contactApi } from '@/lib/api/services';

const toast = { success: vi.fn(), error: vi.fn() };

vi.mock('@/components/layout/TopBar', () => ({ TopBar: () => null }));
vi.mock('@/components/ui/ToastProvider', () => ({ useToastContext: () => toast }));
vi.mock('@/lib/api/services', () => ({
  contactApi: { submitContactForm: vi.fn() },
}));

describe('ContactPage validation (zod 4 issues)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows a field error for each invalid field instead of silently doing nothing', async () => {
    render(<ContactPage />);

    fireEvent.click(screen.getByRole('button', { name: /send message/i }));

    expect(await screen.findByText('Name must be at least 2 characters.')).toBeInTheDocument();
    expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument();
    expect(screen.getByText('Message must be at least 10 characters.')).toBeInTheDocument();
    expect(screen.getByLabelText(/full name/i)).toHaveAttribute('aria-invalid', 'true');
    expect(contactApi.submitContactForm).not.toHaveBeenCalled();
  });

  it('submits once the form is valid', async () => {
    vi.mocked(contactApi.submitContactForm).mockResolvedValueOnce(undefined as never);
    render(<ContactPage />);

    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Ada Lovelace' } });
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'ada@example.com' } });
    fireEvent.change(screen.getByLabelText(/message/i), {
      target: { value: 'I would like to know more about courses.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /send message/i }));

    await waitFor(() =>
      expect(contactApi.submitContactForm).toHaveBeenCalledWith({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        subject: 'General',
        message: 'I would like to know more about courses.',
      }),
    );
  });
});
