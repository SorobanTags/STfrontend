import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/components/ui/ToastProvider';
import { TwoFactorSetup } from './TwoFactorSetup';

vi.mock('@/lib/api/services', () => ({
  twoFactorApi: {
    setupInitiate: vi.fn(),
    setupVerify: vi.fn(),
    disable: vi.fn(),
  },
}));

import { twoFactorApi } from '@/lib/api/services';

const mockedApi = vi.mocked(twoFactorApi, true);

function renderSetup() {
  return render(
    <ToastProvider>
      <TwoFactorSetup />
    </ToastProvider>,
  );
}

async function openDisableDialog(user: ReturnType<typeof userEvent.setup>) {
  mockedApi.setupInitiate.mockResolvedValueOnce({
    qrCode: 'data:image/png;base64,qr',
  } as never);
  mockedApi.setupVerify.mockResolvedValueOnce({
    backupCodes: ['code-one', 'code-two'],
  } as never);

  renderSetup();

  await user.click(screen.getByRole('button', { name: /enable two-factor authentication/i }));
  const codeInput = await screen.findByPlaceholderText('000000');
  await user.type(codeInput, '123456');
  await user.click(screen.getByRole('button', { name: /verify and enable/i }));
  await user.click(await screen.findByRole('button', { name: /disable two-factor authentication/i }));

  return screen.findByLabelText(/6-digit code/i);
}

describe('TwoFactorSetup disable flow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows an inline error and does not call disable for a non-6-digit code', async () => {
    const user = userEvent.setup();
    const input = await openDisableDialog(user);

    await user.type(input, '12ab');
    await user.click(screen.getByRole('button', { name: /^disable$/i }));

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('alert')).toHaveTextContent(/6 digits/i);
    expect(mockedApi.disable).not.toHaveBeenCalled();
  });

  it('calls disable once with a valid code and returns to the inactive step', async () => {
    const user = userEvent.setup();
    mockedApi.disable.mockResolvedValueOnce(undefined as never);
    const input = await openDisableDialog(user);

    await user.type(input, '123456');
    await user.click(screen.getByRole('button', { name: /^disable$/i }));

    expect(mockedApi.disable).toHaveBeenCalledTimes(1);
    expect(mockedApi.disable).toHaveBeenCalledWith('123456');
    expect(
      await screen.findByRole('button', { name: /enable two-factor authentication/i }),
    ).toBeInTheDocument();
  });

  it('makes no API call when the dialog is cancelled', async () => {
    const user = userEvent.setup();
    await openDisableDialog(user);

    await user.click(screen.getByRole('button', { name: /cancel/i }));

    expect(mockedApi.disable).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /disable two-factor authentication/i }),
    ).toBeInTheDocument();
  });
});
