import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { VideoPlayer } from './VideoPlayer';

describe('VideoPlayer quality switch', () => {
  beforeEach(() => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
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
});
