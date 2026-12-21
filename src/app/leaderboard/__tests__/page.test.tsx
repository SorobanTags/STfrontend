import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, render, screen, fireEvent } from '@testing-library/react';
import LeaderboardPage from '../page';
import { leaderboardApi } from '@/lib/api/services';
import type { LeaderboardPeriod, LeaderboardResponse } from '@/types';

vi.mock('@/lib/api/services', () => ({
  leaderboardApi: { get: vi.fn() },
}));
vi.mock('@/lib/hooks/use-auth-store', () => ({
  useAuthStore: () => ({ user: null }),
}));
vi.mock('@/components/ui', () => ({ Breadcrumb: () => null }));
vi.mock('@/components/leaderboard/LeaderboardTable', () => ({
  LeaderboardTable: ({ entries }: { entries: { userId: string; name: string | null }[] }) => (
    <ul data-testid="leaderboard">
      {entries.map((entry) => (
        <li key={entry.userId}>{entry.name}</li>
      ))}
    </ul>
  ),
}));

function response(period: LeaderboardPeriod, name: string): LeaderboardResponse {
  return {
    period,
    currentUser: null,
    entries: [
      { rank: 1, userId: `${period}-1`, name, avatarUrl: null, coursesCompleted: 1, hoursLearned: 1, streakDays: 1 },
    ],
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

describe('LeaderboardPage period switching', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('ignores a slow response for a period the user already left', async () => {
    const week = deferred<LeaderboardResponse>();
    const all = deferred<LeaderboardResponse>();
    vi.mocked(leaderboardApi.get).mockImplementation((period) =>
      period === 'week' ? week.promise : all.promise,
    );

    render(<LeaderboardPage />);
    fireEvent.click(screen.getByRole('tab', { name: 'All Time' }));

    // All Time answers first, then the stale This Week request finishes.
    await act(async () => {
      all.resolve(response('all', 'All-time champion'));
    });
    await act(async () => {
      week.resolve(response('week', 'Weekly leader'));
    });

    expect(screen.getByText('All-time champion')).toBeInTheDocument();
    expect(screen.queryByText('Weekly leader')).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'All Time' })).toHaveAttribute('aria-selected', 'true');
  });

  it('does not show a stale error after switching to a period that loads', async () => {
    let rejectWeek!: (reason: unknown) => void;
    const weekPromise = new Promise<LeaderboardResponse>((_, reject) => {
      rejectWeek = reject;
    });
    vi.mocked(leaderboardApi.get).mockImplementation((period) =>
      period === 'week' ? weekPromise : Promise.resolve(response('month', 'Monthly leader')),
    );

    render(<LeaderboardPage />);
    fireEvent.click(screen.getByRole('tab', { name: 'This Month' }));
    expect(await screen.findByText('Monthly leader')).toBeInTheDocument();

    await act(async () => {
      rejectWeek(new Error('timeout'));
    });

    expect(screen.queryByText(/failed to load leaderboard/i)).not.toBeInTheDocument();
    expect(screen.getByText('Monthly leader')).toBeInTheDocument();
  });
});
