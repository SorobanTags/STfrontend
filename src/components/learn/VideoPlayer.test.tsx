import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { ComponentProps } from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { VideoPlayer } from './VideoPlayer';

function installMediaState(video: HTMLVideoElement) {
  let paused = true;
  let currentTime = 0;
  let duration = 120;
  let playbackRate = 1;
  let defaultPlaybackRate = 1;
  let volume = 1;
  let muted = false;

  Object.defineProperties(video, {
    paused: { configurable: true, get: () => paused },
    currentTime: {
      configurable: true,
      get: () => currentTime,
      set: (value: number) => {
        currentTime = Math.max(0, Math.min(Number(value), duration));
      },
    },
    duration: { configurable: true, get: () => duration },
    playbackRate: {
      configurable: true,
      get: () => playbackRate,
      set: (value: number) => {
        playbackRate = Number(value);
      },
    },
    defaultPlaybackRate: {
      configurable: true,
      get: () => defaultPlaybackRate,
      set: (value: number) => {
        defaultPlaybackRate = Number(value);
      },
    },
    volume: {
      configurable: true,
      get: () => volume,
      set: (value: number) => {
        volume = Number(value);
      },
    },
    muted: {
      configurable: true,
      get: () => muted,
      set: (value: boolean) => {
        muted = Boolean(value);
      },
    },
  });

  return {
    setPaused: (value: boolean) => {
      paused = value;
    },
    setCurrentTime: (value: number) => {
      currentTime = value;
    },
    setDuration: (value: number) => {
      duration = value;
    },
  };
}

async function renderVideoPlayer(
  props: Partial<ComponentProps<typeof VideoPlayer>> = {},
) {
  render(<VideoPlayer src="https://cdn.example.com/lesson.mp4" {...props} />);
  const player = await screen.findByRole('region', { name: 'Video player' });
  const video = player.querySelector('video') as HTMLVideoElement | null;
  if (!video) throw new Error('video element was not rendered');
  const media = installMediaState(video);
  return { player, video, media };
}

describe('VideoPlayer', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    window.sessionStorage.clear();
  });

  it('shows the Play state while a new quality source loads, then Pause after resume', async () => {
    render(
      <VideoPlayer
        src="https://cdn.example.com/lesson-auto.mp4"
        videoQualities={{ '720p': 'https://cdn.example.com/lesson-720.mp4' }}
      />,
    );

    const video = (await waitFor(() => {
      const el = document.querySelector('video');
      if (!el) throw new Error('video not mounted yet');
      return el;
    })) as HTMLVideoElement;

    // Simulate an element that is currently playing.
    Object.defineProperty(video, 'paused', { configurable: true, get: () => false });
    fireEvent.play(video);
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();

    // Switch quality while playing: the element pauses itself on src swap
    // (no 'pause' event), so the UI must not keep showing "Pause".
    fireEvent.click(screen.getByRole('button', { name: 'Video quality' }));
    fireEvent.click(screen.getByRole('button', { name: /set video quality to 720p/i }));
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();

    // Once the new source is ready, playback resumes and the UI follows.
    fireEvent.loadedMetadata(video);
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
    fireEvent.play(video);
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
  });

  it('controls playback, seeking, volume, and muting with keyboard shortcuts', async () => {
    const { player, video, media } = await renderVideoPlayer();
    const playSpy = vi.mocked(HTMLMediaElement.prototype.play);
    const pauseSpy = vi.mocked(HTMLMediaElement.prototype.pause);
    playSpy.mockImplementation(() => {
      media.setPaused(false);
      return Promise.resolve();
    });
    pauseSpy.mockImplementation(() => {
      media.setPaused(true);
    });

    player.focus();

    fireEvent.keyDown(window, { key: ' ' });
    expect(playSpy).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: 'k' });
    expect(pauseSpy).toHaveBeenCalledTimes(1);

    media.setPaused(true);
    media.setCurrentTime(30);

    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(video.currentTime).toBe(40);
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(video.currentTime).toBe(30);

    fireEvent.keyDown(window, { key: '0' });
    expect(video.currentTime).toBe(0);
    fireEvent.keyDown(window, { key: '5' });
    expect(video.currentTime).toBe(60);

    fireEvent.keyDown(window, { key: 'ArrowDown' });
    expect(video.volume).toBeCloseTo(0.9);
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    expect(video.volume).toBeCloseTo(1);

    fireEvent.keyDown(window, { key: 'm' });
    expect(video.muted).toBe(true);
    fireEvent.keyDown(window, { key: 'M' });
    expect(video.muted).toBe(false);
  });

  it('steps playback speed from 0.5x to 2x via keyboard and select', async () => {
    const { player, video, media } = await renderVideoPlayer();
    const speedSelect = screen.getByRole('combobox', { name: 'Playback speed' });
    const status = screen.getByRole('status');

    expect(speedSelect).toHaveValue('1');
    expect(screen.getByRole('option', { name: '0.5×' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: '2×' })).toBeInTheDocument();

    player.focus();

    fireEvent.keyDown(window, { key: '>' });
    expect(video.playbackRate).toBe(1.25);
    expect(speedSelect).toHaveValue('1.25');
    expect(status).toHaveTextContent('Playback speed 1.25×');

    fireEvent.keyDown(window, { key: '>' });
    fireEvent.keyDown(window, { key: '>' });
    fireEvent.keyDown(window, { key: '>' });
    expect(video.playbackRate).toBe(2);
    fireEvent.keyDown(window, { key: '>' });
    expect(video.playbackRate).toBe(2);

    fireEvent.keyDown(window, { key: '<' });
    expect(video.playbackRate).toBe(1.75);

    fireEvent.change(speedSelect, { target: { value: '0.5' } });
    expect(video.playbackRate).toBe(0.5);
    expect(status).toHaveTextContent('Playback speed 0.5×');

    fireEvent.keyDown(window, { key: ',' });
    expect(video.playbackRate).toBe(0.5);
    fireEvent.keyDown(window, { key: '.' });
    expect(video.playbackRate).toBe(0.75);

    media.setDuration(120);
    fireEvent.loadedMetadata(video);
    expect(video.playbackRate).toBe(0.75);
  });

  it('ignores shortcuts while typing, using modifiers, or focused outside the player', async () => {
    render(
      <>
        <VideoPlayer src="https://cdn.example.com/lesson.mp4" />
        <input aria-label="Notes" />
        <button type="button">Outside control</button>
      </>,
    );

    const player = await screen.findByRole('region', { name: 'Video player' });
    const input = screen.getByRole('textbox', { name: 'Notes' });
    const outsideButton = screen.getByRole('button', { name: 'Outside control' });
    const playSpy = vi.mocked(HTMLMediaElement.prototype.play);

    input.focus();
    fireEvent.keyDown(input, { key: 'k' });
    expect(playSpy).not.toHaveBeenCalled();

    player.focus();
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    fireEvent.keyDown(window, { key: 'k', metaKey: true });
    fireEvent.keyDown(window, { key: 'k', altKey: true });
    expect(playSpy).not.toHaveBeenCalled();

    outsideButton.focus();
    fireEvent.keyDown(outsideButton, { key: ' ' });
    expect(playSpy).not.toHaveBeenCalled();

    player.focus();
    fireEvent.keyDown(window, { key: 'k' });
    expect(playSpy).toHaveBeenCalledTimes(1);
  });

  it('opens and closes the keyboard shortcuts help with the button and question mark', async () => {
    const { player } = await renderVideoPlayer();
    const helpButton = screen.getByRole('button', { name: 'Keyboard shortcuts' });

    fireEvent.click(helpButton);
    expect(
      await screen.findByRole('dialog', { name: 'Keyboard Shortcuts' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/increase playback speed/i)).toBeInTheDocument();

    fireEvent.keyDown(document.body, { key: 'Escape' });
    await waitFor(() => {
      expect(
        screen.queryByRole('dialog', { name: 'Keyboard Shortcuts' }),
      ).not.toBeInTheDocument();
    });
    expect(helpButton).toHaveFocus();

    player.focus();
    fireEvent.keyDown(window, { key: '?' });
    expect(
      await screen.findByRole('dialog', { name: 'Keyboard Shortcuts' }),
    ).toBeInTheDocument();

    fireEvent.keyDown(document.body, { key: '?' });
    await waitFor(() => {
      expect(
        screen.queryByRole('dialog', { name: 'Keyboard Shortcuts' }),
      ).not.toBeInTheDocument();
    });
  });
});
