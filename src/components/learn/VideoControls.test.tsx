import { describe, it, expect, vi } from 'vitest';
import { createRef } from 'react';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { VideoControls } from './VideoControls';

function makeProps() {
  return {
    playing: false,
    currentTime: 0,
    duration: 120,
    volume: 1,
    muted: false,
    speed: 1,
    subtitlesOn: false,
    isFullscreen: false,
    hasCaptions: false,
    autoplay: false,
    onAutoplayChange: vi.fn(),
    quality: 'auto' as const,
    onQualityChange: vi.fn(),
    onPlayPause: vi.fn(),
    onSeek: vi.fn(),
    onVolume: vi.fn(),
    onMute: vi.fn(),
    onSpeed: vi.fn(),
    onSubtitles: vi.fn(),
    onFullscreen: vi.fn(),
  };
}

describe('VideoControls', () => {
  it('offers playback speeds from 0.5x to 2x and reports selections', () => {
    const props = makeProps();
    render(<VideoControls {...props} />);

    const speed = screen.getByRole('combobox', { name: 'Playback speed' });
    expect(
      within(speed)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['0.5×', '0.75×', '1×', '1.25×', '1.5×', '1.75×', '2×']);

    fireEvent.change(speed, { target: { value: '2' } });
    expect(props.onSpeed).toHaveBeenCalledWith(2);

    fireEvent.change(speed, { target: { value: '0.5' } });
    expect(props.onSpeed).toHaveBeenCalledWith(0.5);
  });

  it('wires the keyboard shortcuts help button to its ref and callback', () => {
    const props = makeProps();
    const shortcutsButtonRef = createRef<HTMLButtonElement>();
    const onOpenShortcuts = vi.fn();
    render(
      <VideoControls
        {...props}
        shortcutsButtonRef={shortcutsButtonRef}
        onOpenShortcuts={onOpenShortcuts}
      />,
    );

    const button = screen.getByRole('button', { name: 'Keyboard shortcuts' });
    expect(button).toHaveAttribute('aria-haspopup', 'dialog');
    expect(shortcutsButtonRef.current).toBe(button);

    fireEvent.click(button);
    expect(onOpenShortcuts).toHaveBeenCalledTimes(1);
  });
});
