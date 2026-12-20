# Video player: keyboard shortcuts and playback speed

The lesson video player (`src/components/learn/VideoPlayer.tsx`) supports
keyboard-driven playback and variable playback speed from `0.5x` to `2x`.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `Space` / `K` | Play / pause |
| `←` / `→` | Seek backward / forward 10 seconds |
| `↑` / `↓` | Volume up / down 10% |
| `<` / `>` (or `,` / `.`) | Decrease / increase playback speed |
| `M` | Mute / unmute |
| `F` | Toggle fullscreen |
| `0`–`9` | Jump to 0%–90% of the video |
| `?` | Open / close the keyboard shortcuts dialog |

Shortcuts are ignored:

- while typing in an input, textarea, select, or contenteditable element;
- when `Ctrl`, `Meta`, or `Alt` is held;
- when focus is on an interactive control inside the player (so native button
  and select keyboard behavior still works);
- when focus is outside the player and outside the document body.

The player wrapper is a labelled, focusable `region` (`Video player`), and the
video surface takes focus on click so shortcuts remain in scope after pointer
interaction. The controls include a keyboard shortcuts button that opens the
same dialog as `?`; the dialog traps focus, closes with `Escape`, and returns
focus to the button that opened it.

## Playback speed

`src/lib/video-playback.ts` owns the speed rules:

- supported range: `0.5x`–`2x`, clamped and rounded to two decimals;
- presets: `0.5x`, `0.75x`, `1x`, `1.25x`, `1.5x`, `1.75x`, `2x`;
- keyboard stepping moves to the next higher/lower preset and stops at the
  bounds;
- non-preset rates snap to the next preset in the direction of the step.

Changing speed updates both `defaultPlaybackRate` and `playbackRate` on the
video element, so the selected speed is reapplied when metadata loads after a
quality or source switch. Speed changes and mute/unmute are announced through a
polite `role="status"` live region for screen reader users.

## Tests

- `src/lib/video-playback.test.ts` — range, clamping, formatting, and stepping.
- `src/components/learn/VideoControls.test.tsx` — speed options and shortcuts button.
- `src/components/learn/VideoPlayer.test.tsx` — keyboard controls, scoping and
  modifier guards, speed persistence across metadata reloads, and dialog
  open/close/focus restoration.
