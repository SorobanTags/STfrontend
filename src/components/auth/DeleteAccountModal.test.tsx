import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import DeleteAccountModal from './DeleteAccountModal';

const { deleteAccountApi } = vi.hoisted(() => ({
  deleteAccountApi: vi.fn(),
}));

vi.mock('@/lib/api/services', () => ({
  usersApi: { deleteAccount: deleteAccountApi },
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn() }) }));

function advanceToPasswordStep() {
  fireEvent.click(screen.getByLabelText(/i understand/i));
  fireEvent.click(screen.getByRole('button', { name: /continue/i }));
}

describe('DeleteAccountModal', () => {
  beforeEach(() => {
    deleteAccountApi.mockReset();
  });

  it('renders nothing when closed', () => {
    render(<DeleteAccountModal open={false} onClose={vi.fn()} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('requires acknowledging the consequences before continuing', async () => {
    render(<DeleteAccountModal open onClose={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: /continue/i }));

    expect(await screen.findByText(/please confirm that you understand/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/current password/i)).not.toBeInTheDocument();
  });

  it('requires the current password before deleting', async () => {
    render(<DeleteAccountModal open onClose={vi.fn()} />);

    advanceToPasswordStep();
    expect(await screen.findByRole('heading', { name: /confirm your identity/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /delete account/i }));

    expect(await screen.findByText(/current password is required/i)).toBeInTheDocument();
    expect(deleteAccountApi).not.toHaveBeenCalled();
  });

  it('deletes the account with the entered password and confirms success', async () => {
    deleteAccountApi.mockResolvedValueOnce(undefined);
    render(<DeleteAccountModal open onClose={vi.fn()} />);

    advanceToPasswordStep();
    fireEvent.change(await screen.findByLabelText(/current password/i), {
      target: { value: 'correct horse battery staple' },
    });
    fireEvent.click(screen.getByRole('button', { name: /delete account/i }));

    expect(await screen.findByRole('heading', { name: /your account has been deleted/i })).toBeInTheDocument();
    expect(deleteAccountApi).toHaveBeenCalledWith('correct horse battery staple');
  });

  it('surfaces the API error and stays on the password step when deletion fails', async () => {
    deleteAccountApi.mockRejectedValueOnce({
      response: { data: { message: 'Incorrect password' } },
    });
    render(<DeleteAccountModal open onClose={vi.fn()} />);

    advanceToPasswordStep();
    fireEvent.change(await screen.findByLabelText(/current password/i), {
      target: { value: 'wrong-password' },
    });
    fireEvent.click(screen.getByRole('button', { name: /delete account/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect password');
    expect(screen.getByRole('heading', { name: /confirm your identity/i })).toBeInTheDocument();
  });
});
