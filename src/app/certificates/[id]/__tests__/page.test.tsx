import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import CertificateVerifyPage from '../page';
import { getCertificateVerification } from '@/lib/api/server';

vi.mock('@/lib/api/server', () => ({
  getCertificateVerification: vi.fn(),
}));

const CERT_ID = 'cert-123';

const validResult = {
  valid: true,
  certificate: {
    id: CERT_ID,
    courseTitle: 'Soroban Smart Contracts',
    issuedAt: '2026-01-15T00:00:00.000Z',
    txHash: 'abcdef1234567890abcdef1234567890',
    student: { name: 'Ada Learner', stellarAddress: 'GABCDEF' },
    course: { instructor: { name: 'Jane Teacher' } },
  },
};

async function renderPage(id = CERT_ID) {
  const element = await CertificateVerifyPage({ params: { id } });
  return render(element);
}

describe('Certificate verification page – social sharing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders share buttons for a valid certificate', async () => {
    vi.mocked(getCertificateVerification).mockResolvedValue(validResult);
    await renderPage();

    expect(screen.getByText('Share this certificate')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /share on linkedin/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /share on twitter/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /share on facebook/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /copy share link/i })).toBeInTheDocument();
  });

  it('does not render share buttons when the certificate is invalid', async () => {
    vi.mocked(getCertificateVerification).mockResolvedValue({ valid: false, reason: 'Revoked' });
    await renderPage();

    expect(screen.queryByText('Share this certificate')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /share on linkedin/i })).not.toBeInTheDocument();
  });

  it('does not render share buttons when the certificate is not found', async () => {
    vi.mocked(getCertificateVerification).mockRejectedValue(new Error('404'));
    await renderPage();

    expect(screen.queryByRole('button', { name: /share on linkedin/i })).not.toBeInTheDocument();
  });

  it('shares the absolute certificate URL on LinkedIn', async () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    vi.mocked(getCertificateVerification).mockResolvedValue(validResult);
    await renderPage();

    fireEvent.click(screen.getByRole('button', { name: /share on linkedin/i }));

    const shareUrl = openSpy.mock.calls[0][0] as string;
    expect(shareUrl).toContain('linkedin.com/sharing/share-offsite/');
    expect(shareUrl).toContain(
      encodeURIComponent(`https://sorobanlard.app/certificates/${CERT_ID}`),
    );
    openSpy.mockRestore();
  });
});
