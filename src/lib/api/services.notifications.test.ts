import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { patch } = vi.hoisted(() => ({ patch: vi.fn() }));

vi.mock('@/lib/api/client', () => ({
  apiClient: { get: vi.fn(), patch },
}));

import { notificationsApi } from '@/lib/api/services';

const UPDATED_EVENT = 'sorobanlard:notifications-updated';

describe('notificationsApi mark-read events', () => {
  let onUpdated: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    patch.mockReset();
    localStorage.clear();
    onUpdated = vi.fn();
    window.addEventListener(UPDATED_EVENT, onUpdated);
  });

  afterEach(() => {
    window.removeEventListener(UPDATED_EVENT, onUpdated);
  });

  it('emits notifications-updated after a successful markRead', async () => {
    patch.mockResolvedValueOnce({ data: {} });

    await notificationsApi.markRead('n-1');

    expect(patch).toHaveBeenCalledWith('/notifications/n-1/read');
    expect(onUpdated).toHaveBeenCalledTimes(1);
  });

  it('emits notifications-updated after a successful markAllRead', async () => {
    patch.mockResolvedValueOnce({ data: {} });

    await notificationsApi.markAllRead();

    expect(patch).toHaveBeenCalledWith('/notifications/read-all');
    expect(onUpdated).toHaveBeenCalledTimes(1);
  });

  it('updates local storage and emits once when markRead falls back', async () => {
    patch.mockRejectedValueOnce(new Error('offline'));
    localStorage.setItem(
      'sorobanlard_notifications',
      JSON.stringify([
        { id: 'n-1', read: false, userKey: 'anonymous', createdAt: new Date().toISOString() },
      ]),
    );

    await notificationsApi.markRead('n-1');

    const stored = JSON.parse(localStorage.getItem('sorobanlard_notifications') ?? '[]');
    expect(stored[0].read).toBe(true);
    expect(onUpdated).toHaveBeenCalledTimes(1);
  });
});
