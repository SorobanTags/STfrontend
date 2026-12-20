'use client';

import React, {
  useRef, useState, useEffect, useCallback,
  forwardRef, useImperativeHandle
} from 'react';
import dynamic from 'next/dynamic';
import { Loader2 } from 'lucide-react';
import { VideoControls } from './VideoControls';
import { KeyboardShortcutsModal } from './KeyboardShortcutsModal';
import {
  DEFAULT_PLAYBACK_SPEED,
  clampPlaybackSpeed,
  formatPlaybackSpeed,
  stepPlaybackSpeed,
} from '@/lib/video-playback';
import type { VideoQualityLevel, VideoQualities } from '@/types';

// ── Types ──────────────────────────────────────────────────────────
interface VideoPlayerProps {
  /** URL of the video to play */
  src: string;
  /** Per-resolution source URLs for the quality selector */
  videoQualities?: VideoQualities;
  /** URL of the WebVTT subtitle track (optional) */
  captionsUrl?: string;
  /** enrollment id — used when saving progress to the API */
  enrollmentId?: string;
  /** lesson id — used when saving progress to the API */
  lessonId?: string;
  /** Called with the current watched seconds whenever progress is saved */
  onProgress?: (watchedSecs: number) => void;
  /** Called once when the video reaches ≥95% of its duration */
  onComplete?: () => void;
  /** Called when the video element fires its 'ended' event */
  onEnded?: () => void;
  /** Whether autoplay-next is currently enabled */
  autoplay?: boolean;
  /** Called when the user toggles the autoplay switch in the controls */
  onAutoplayChange?: (enabled: boolean) => void;
  /** Whether loop mode is initially enabled (repeats the current section) */
  loop?: boolean;
  /** Called when the user toggles the loop switch in the controls */
  onLoopChange?: (enabled: boolean) => void;
  /** Class name applied to the outermost wrapper */
  className?: string;
}

// ── Constants ─────────────────────────────────────────────────────
const AUTOSAVE_INTERVAL_MS  = 30_000; // save every 30 s
const COMPLETION_THRESHOLD  = 0.95;   // 95 %
const CAPTIONS_STORAGE_KEY = 'sorobanlard-captions-enabled';
const POSITION_STORAGE_PREFIX = 'sorobanlard_position';
// Ignore stored positions this close to the start or the end of the video
const MIN_RESUME_SECS = 5;
const RESUME_END_MARGIN = 0.95;

/** localStorage key for a lesson's saved playback position */
export const positionStorageKey = (lessonId: string) =>
  `${POSITION_STORAGE_PREFIX}_${lessonId}`;

/** Read the saved playback position (seconds) for a lesson, or null */
export const loadPlaybackPosition = (lessonId: string): number | null => {
  try {
    const raw = window.localStorage.getItem(positionStorageKey(lessonId));
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
};

/** Persist the playback position (seconds) for a lesson */
export const savePlaybackPosition = (lessonId: string, seconds: number) => {
  try {
    window.localStorage.setItem(
      positionStorageKey(lessonId),
      String(Math.floor(seconds)),
    );
  } catch {
    // storage may be unavailable (private mode / quota) — never crash playback
  }
};

function isEditableElement(element: HTMLElement | null): boolean {
  if (!element) return false;
  const tag = element.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || element.isContentEditable;
}

function isInteractiveElement(element: HTMLElement | null): boolean {
  if (!element) return false;
  return Boolean(
    element.closest(
      'button, a, input, select, textarea, [role="button"], [role="slider"], [contenteditable="true"]',
    ),
  );
}

// ── Component ─────────────────────────────────────────────────────
const VideoPlayerInner = forwardRef<
  HTMLVideoElement,
  VideoPlayerProps
>(function VideoPlayerComponent({
  src,
  videoQualities,
  captionsUrl,
  enrollmentId,
  lessonId,
  onProgress,
  onComplete,
  onEnded,
  autoplay = false,
  onAutoplayChange,
  loop: loopProp = false,
  onLoopChange,
  className = '',
}, ref) {
  // ── Refs ──────────────────────────────────────────────────────
  const videoRef      = useRef<HTMLVideoElement | null>(null);
  useImperativeHandle(ref, () => videoRef.current!, [])
  const wrapperRef    = useRef<HTMLDivElement | null>(null);
  const saveTimerRef  = useRef<ReturnType<typeof setInterval> | null>(null);
  const completedRef  = useRef(false);        // fire onComplete only once
  const controlsTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const captionsTrackRef = useRef<HTMLTrackElement | null>(null);
  const shortcutsButtonRef = useRef<HTMLButtonElement>(null);
  const speedRef = useRef<number>(DEFAULT_PLAYBACK_SPEED);
  const shortcutsOpenRef = useRef(false);

  // ── State ─────────────────────────────────────────────────────
  const [playing,      setPlaying]      = useState(false);
  const [currentTime,  setCurrentTime]  = useState(0);
  const [duration,     setDuration]     = useState(0);
  const [volume,       setVolume]       = useState(1);
  const [muted,        setMuted]        = useState(false);
  const [speed,        setSpeed]        = useState<number>(DEFAULT_PLAYBACK_SPEED);
  const [subtitlesOn, setSubtitlesOn] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.sessionStorage.getItem(CAPTIONS_STORAGE_KEY) === 'true';
  });
  const [loop,         setLoop]         = useState(loopProp);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPip,        setIsPip]        = useState(false);
  const [pipSupported, setPipSupported] = useState(false);
  const [buffering,    setBuffering]    = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  // ── Quality state ─────────────────────────────────────────────
  const [quality, setQuality] = useState<VideoQualityLevel>('auto');
  // Tracks the URL currently loaded into the <video> element
  const [activeSrc, setActiveSrc] = useState(src);
  // Stash position before switching so we can restore it after load
  const pendingSeekRef = useRef<number | null>(null);
  // Whether playback should resume once the swapped source has loaded
  const pendingPlayRef = useRef(false);

  // ── Reset quality when the lesson changes ────────────────────
  useEffect(() => {
    setQuality('auto');
    setActiveSrc(src);
    pendingSeekRef.current = null;
    pendingPlayRef.current = false;
  }, [src]);

  // ── Save progress helper ──────────────────────────────────────
  const saveProgress = useCallback(async () => {
    const vid = videoRef.current;
    if (!vid) return;
    const watched = Math.floor(vid.currentTime);
    // Always keep a local copy so playback can resume without the API
    if (lessonId) savePlaybackPosition(lessonId, watched);
    if (!enrollmentId || !lessonId) return;
    try {
      // Dynamic import keeps the heavy API client out of the initial bundle
      const { lessonsApi } = await import('@/lib/api/services');
      await lessonsApi.updateProgress(lessonId, enrollmentId, watched);
      onProgress?.(watched);
    } catch {
      // silently swallow — progress save should never crash the player
    }
  }, [enrollmentId, lessonId, onProgress]);

  // ── Auto-save every 30 s ──────────────────────────────────────
  useEffect(() => {
    saveTimerRef.current = setInterval(saveProgress, AUTOSAVE_INTERVAL_MS);
    return () => {
      if (saveTimerRef.current) clearInterval(saveTimerRef.current);
    };
  }, [saveProgress]);

  // ── Save the position when the player unmounts or the lesson changes ──
  useEffect(() => {
    return () => {
      const vid = videoRef.current;
      if (!vid || !lessonId) return;
      savePlaybackPosition(lessonId, vid.currentTime);
    };
  }, [lessonId]);

  // ── Sync subtitle track visibility ───────────────────────────
  const syncCaptionTrack = useCallback(() => {
    const track = captionsTrackRef.current?.track;
    if (track) track.mode = subtitlesOn && captionsUrl ? 'showing' : 'hidden';
  }, [captionsUrl, subtitlesOn]);

  useEffect(() => {
    syncCaptionTrack();
  }, [syncCaptionTrack, activeSrc]);

  // ── Fullscreen change listener ────────────────────────────────
  useEffect(() => {
    const handleFsChange = () => {
      const fsElement =
        document.fullscreenElement ??
        (document as Document & { webkitFullscreenElement?: Element | null })
          .webkitFullscreenElement ??
        null;
      const active = !!fsElement;
      setIsFullscreen(active);

      // Mobile browsers (notably iOS Safari) can leave the player stuck in a
      // fullscreen-sized layout after exiting, showing black bars. Re-apply
      // the inline sizing once the fullscreen transition has settled.
      if (!active) {
        const wrapper = wrapperRef.current;
        const vid = videoRef.current;
        if (wrapper) {
          wrapper.style.removeProperty('width');
          wrapper.style.removeProperty('height');
        }
        if (vid) {
          vid.style.removeProperty('width');
          vid.style.removeProperty('height');
          vid.style.removeProperty('object-fit');
        }
        // Force a reflow so the browser recalculates the layout immediately.
        void wrapper?.offsetHeight;
      }
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
    };
  }, []);

  // ── Picture-in-picture support + state listeners ──────────────
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    setPipSupported(
      typeof document !== 'undefined' &&
        document.pictureInPictureEnabled === true &&
        typeof vid.requestPictureInPicture === 'function',
    );
    const handleEnter = () => setIsPip(true);
    const handleLeave = () => setIsPip(false);
    vid.addEventListener('enterpictureinpicture', handleEnter);
    vid.addEventListener('leavepictureinpicture', handleLeave);
    return () => {
      vid.removeEventListener('enterpictureinpicture', handleEnter);
      vid.removeEventListener('leavepictureinpicture', handleLeave);
    };
  }, []);

  // ── Keyboard shortcuts ────────────────────────────────────────
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      // Only act when the wrapper (or something inside it) has focus,
      // OR when no interactive element outside the player is focused.
      const tag = (document.activeElement as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const vid = videoRef.current;
      if (!vid) return;

      switch (e.key) {
        case ' ':
        case 'k':
          e.preventDefault();
          togglePlayPause();
          break;
        case 'f':
        case 'F':
          e.preventDefault();
          toggleFullscreen();
          break;
        case 'm':
        case 'M':
          e.preventDefault();
          handleMute();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          handleSeek(Math.max(0, vid.currentTime - 10));
          break;
        case 'ArrowRight':
          e.preventDefault();
          handleSeek(Math.min(vid.duration || Infinity, vid.currentTime + 10));
          break;
        case 'ArrowUp':
          e.preventDefault();
          handleVolume(Math.min(1, vid.volume + 0.1));
          break;
        case 'ArrowDown':
          e.preventDefault();
          handleVolume(Math.max(0, vid.volume - 0.1));
          break;
        case '0':
        case '1':
        case '2':
        case '3':
        case '4':
        case '5':
        case '6':
        case '7':
        case '8':
        case '9':
          if (vid.duration) {
            e.preventDefault();
            const pct = parseInt(e.key, 10) / 10;
            handleSeek(vid.duration * pct);
          }
          break;
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Auto-hide controls after 5 s of inactivity ───────────────
  const resetControlsTimer = useCallback(() => {
    setShowControls(true);
    if (controlsTimerRef.current) clearTimeout(controlsTimerRef.current);
    controlsTimerRef.current = setTimeout(() => {
      if (!shortcutsOpenRef.current && videoRef.current && !videoRef.current.paused) {
        setShowControls(false);
      }
    }, CONTROLS_HIDE_DELAY_MS);
  }, []);

  // ── Playback handlers ─────────────────────────────────────────
  const togglePlayPause = useCallback(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      void vid.play();
    } else {
      vid.pause();
    }
  }, []);

  const handleSeek = useCallback((time: number) => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.currentTime = time;
    setCurrentTime(time);
  }, []);

  const handleVolume = useCallback((v: number) => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.volume = v;
    setVolume(v);
    setMuted(v === 0);
  }, []);

  const handleMute = useCallback(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = !vid.muted;
    setMuted(vid.muted);
    setAnnouncement(vid.muted ? 'Muted' : 'Unmuted');
  }, []);

  const toggleFullscreen = useCallback(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const fsElement = document.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
    if (fsElement) {
      if (document.exitFullscreen) {
        void document.exitFullscreen();
      } else {
        void doc.webkitExitFullscreen?.();
      }
    } else {
      const el = wrapper as HTMLDivElement & {
        webkitRequestFullscreen?: () => Promise<void> | void;
      };
      if (el.requestFullscreen) {
        void el.requestFullscreen();
      } else {
        void el.webkitRequestFullscreen?.();
      }
    }
  }, []);

  const togglePip = useCallback(async () => {
    const vid = videoRef.current;
    if (!vid || typeof document === 'undefined') return;
    if (!document.pictureInPictureEnabled) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await vid.requestPictureInPicture();
      }
    } catch {
      // PiP can be rejected (e.g. no user gesture) — leave state untouched
    }
  }, []);

  const applyPlaybackSpeed = useCallback((rate: number) => {
    const next = clampPlaybackSpeed(rate);
    const vid = videoRef.current;
    speedRef.current = next;
    if (vid) {
      vid.defaultPlaybackRate = next;
      vid.playbackRate = next;
    }
    setSpeed(next);
    setAnnouncement(`Playback speed ${formatPlaybackSpeed(next)}`);
  }, []);

  const handleSpeedChange = useCallback((s: number) => {
    applyPlaybackSpeed(s);
  }, [applyPlaybackSpeed]);

  const adjustPlaybackSpeed = useCallback((direction: 1 | -1) => {
    applyPlaybackSpeed(stepPlaybackSpeed(speedRef.current, direction));
  }, [applyPlaybackSpeed]);

  const handleQualityChange = useCallback((level: VideoQualityLevel) => {
    const vid = videoRef.current;
    if (!vid) return;
    const nextSrc = level === 'auto' ? src : videoQualities?.[level];
    if (!nextSrc) return;
    pendingSeekRef.current = vid.currentTime;
    pendingPlayRef.current = !vid.paused;
    // Swapping `src` pauses the element without firing a 'pause' event, so
    // sync the UI now; the 'play' event re-sets it once playback resumes.
    setPlaying(false);
    setQuality(level);
    setActiveSrc(nextSrc);
  }, [src, videoQualities]);

  const handleLoadedMetadata = useCallback(() => {
    const vid = videoRef.current;
    if (!vid) return;
    setDuration(vid.duration || 0);
    const rate = clampPlaybackSpeed(speedRef.current);
    vid.defaultPlaybackRate = rate;
    vid.playbackRate = rate;
    if (pendingSeekRef.current != null) {
      const resumeAt = pendingSeekRef.current;
      vid.currentTime = resumeAt;
      setCurrentTime(resumeAt);
      pendingSeekRef.current = null;
    }
    if (pendingPlayRef.current) {
      pendingPlayRef.current = false;
      void vid.play();
    }
    syncCaptionTrack();
  }, [syncCaptionTrack]);

  const handleTimeUpdate = useCallback(() => {
    const vid = videoRef.current;
    if (!vid) return;
    setCurrentTime(vid.currentTime);
    if (
      !completedRef.current &&
      vid.duration > 0 &&
      vid.currentTime / vid.duration >= COMPLETION_THRESHOLD
    ) {
      completedRef.current = true;
      onComplete?.();
    }
  }, [onComplete]);

  const handleEnded = useCallback(() => {
    const vid = videoRef.current;
    if (loop && vid) {
      // Repeat the current section from the start instead of ending.
      vid.currentTime = 0;
      setCurrentTime(0);
      void vid.play();
      return;
    }
    setPlaying(false);
    onEnded?.();
  }, [loop, onEnded]);

  const handleLoopChange = useCallback((enabled: boolean) => {
    setLoop(enabled);
    onLoopChange?.(enabled);
  }, [onLoopChange]);

  const handlePlay = useCallback(() => {
    setPlaying(true);
    resetControlsTimer();
  }, [resetControlsTimer]);

  const handlePause = useCallback(() => {
    setPlaying(false);
    setShowControls(true);
    void saveProgress();
  }, [saveProgress]);

  const handleWaiting = useCallback(() => setBuffering(true), []);
  const handlePlaying = useCallback(() => setBuffering(false), []);

  const handleVideoClick = useCallback(() => {
    wrapperRef.current?.focus({ preventScroll: true });
    togglePlayPause();
  }, [togglePlayPause]);

  const openShortcuts = useCallback(() => {
    shortcutsOpenRef.current = true;
    setShowControls(true);
    setShortcutsOpen(true);
  }, []);

  const closeShortcuts = useCallback(() => {
    shortcutsOpenRef.current = false;
    setShortcutsOpen(false);
    shortcutsButtonRef.current?.focus();
  }, []);

  // ── Effects ───────────────────────────────────────────────────
  useEffect(() => {
    saveTimerRef.current = setInterval(saveProgress, AUTOSAVE_INTERVAL_MS);
    return () => {
      if (saveTimerRef.current) clearInterval(saveTimerRef.current);
    };
  }, [saveProgress]);

  useEffect(() => {
    window.sessionStorage.setItem(CAPTIONS_STORAGE_KEY, String(subtitlesOn));
  }, [subtitlesOn]);

  useEffect(() => {
    syncCaptionTrack();
  }, [syncCaptionTrack, activeSrc]);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  useEffect(() => () => {
    if (controlsTimerRef.current) clearTimeout(controlsTimerRef.current);
  }, []);

  // ── Keyboard shortcuts ────────────────────────────────────────
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;

      const wrapper = wrapperRef.current;
      const vid = videoRef.current;
      if (!wrapper || !vid) return;

      if (shortcutsOpenRef.current) {
        if (e.key === '?') {
          e.preventDefault();
          closeShortcuts();
        }
        return;
      }

      const activeElement = document.activeElement as HTMLElement | null;
      const playerHasFocus = Boolean(activeElement && wrapper.contains(activeElement));
      const bodyHasFocus =
        !activeElement ||
        activeElement === document.body ||
        activeElement === document.documentElement;

      if (isEditableElement(activeElement)) return;
      if (playerHasFocus && isInteractiveElement(activeElement)) return;
      if (!playerHasFocus && !bodyHasFocus) return;

      const key = e.key;
      const normalizedKey = key.length === 1 ? key.toLowerCase() : key;
      let handled = false;

      switch (normalizedKey) {
        case ' ':
        case 'k':
          togglePlayPause();
          handled = true;
          break;
        case 'f':
          toggleFullscreen();
          handled = true;
          break;
        case 'm':
          handleMute();
          handled = true;
          break;
        case 'ArrowLeft':
          handleSeek(Math.max(0, vid.currentTime - 10));
          handled = true;
          break;
        case 'ArrowRight':
          handleSeek(
            Math.min(Number.isFinite(vid.duration) ? vid.duration : Infinity, vid.currentTime + 10),
          );
          handled = true;
          break;
        case 'ArrowUp':
          handleVolume(Math.min(1, Math.round((vid.volume + 0.1) * 10) / 10));
          handled = true;
          break;
        case 'ArrowDown':
          handleVolume(Math.max(0, Math.round((vid.volume - 0.1) * 10) / 10));
          handled = true;
          break;
        case '<':
        case ',':
          adjustPlaybackSpeed(-1);
          handled = true;
          break;
        case '>':
        case '.':
          adjustPlaybackSpeed(1);
          handled = true;
          break;
        case '?':
          openShortcuts();
          handled = true;
          break;
        default:
          if (/^[0-9]$/.test(key) && Number.isFinite(vid.duration) && vid.duration > 0) {
            handled = true;
            handleSeek(vid.duration * (Number(key) / 10));
          }
          break;
      }

      if (handled) {
        e.preventDefault();
        resetControlsTimer();
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [
    adjustPlaybackSpeed,
    closeShortcuts,
    handleMute,
    handleSeek,
    handleVolume,
    openShortcuts,
    resetControlsTimer,
    toggleFullscreen,
    togglePlayPause,
  ]);

  return (
    <div
      ref={wrapperRef}
      className={`relative group bg-black rounded-lg overflow-hidden ${
        isFullscreen ? 'w-screen h-screen' : ''
      } ${className}`}
      onMouseMove={resetControlsTimer}
      onMouseLeave={() => {
        if (controlsTimerRef.current) clearTimeout(controlsTimerRef.current);
        controlsTimerRef.current = setTimeout(() => {
          if (videoRef.current && !videoRef.current.paused) {
            setShowControls(false);
          }
        }, CONTROLS_HIDE_DELAY_MS);
      }}
    >
      {/* eslint-disable-next-line jsx-a11y/media-has-caption -- captions handled via <track> */}
      <video
        ref={videoRef}
        src={activeSrc}
        className="w-full h-full object-contain"
        playsInline
        onLoadedMetadata={handleLoadedMetadata}
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleEnded}
        onPlay={handlePlay}
        onPause={handlePause}
        onWaiting={handleWaiting}
        onPlaying={handlePlaying}
        onClick={togglePlayPause}
      >
        {/* eslint-disable-next-line jsx-a11y/media-has-caption -- captions are rendered conditionally via <track> */}
        <video
          ref={videoRef}
          src={activeSrc}
          className="w-full h-full"
          playsInline
          onLoadedMetadata={handleLoadedMetadata}
          onTimeUpdate={handleTimeUpdate}
          onEnded={handleEnded}
          onPlay={handlePlay}
          onPause={handlePause}
          onWaiting={handleWaiting}
          onPlaying={handlePlaying}
          onClick={handleVideoClick}
        >
          {captionsUrl && (
            <track
              ref={captionsTrackRef}
              kind="subtitles"
              src={captionsUrl}
              srcLang="en"
              label="English"
              default={subtitlesOn}
            />
          )}
        </video>

        <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {announcement}
        </span>

        {buffering && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <Loader2 className="w-10 h-10 text-white animate-spin" />
          </div>
        )}

        <div
          className={
            showControls
              ? 'opacity-100 transition-opacity'
              : 'pointer-events-none opacity-0 transition-opacity'
          }
        >
          <VideoControls
            playing={playing}
            currentTime={currentTime}
            duration={duration}
            volume={volume}
            muted={muted}
            speed={speed}
            quality={quality}
            videoQualities={videoQualities}
            subtitlesOn={subtitlesOn}
            isFullscreen={isFullscreen}
            hasCaptions={Boolean(captionsUrl)}
            autoplay={autoplay}
            onPlayPause={togglePlayPause}
            onSeek={handleSeek}
            onVolume={handleVolume}
            onMute={handleMute}
            onSpeed={handleSpeedChange}
            onQualityChange={handleQualityChange}
            onSubtitles={() => setSubtitlesOn((v) => !v)}
            onFullscreen={toggleFullscreen}
            onAutoplayChange={onAutoplayChange ?? (() => {})}
            shortcutsButtonRef={shortcutsButtonRef}
            onOpenShortcuts={openShortcuts}
          />
        </div>
      </div>

      {shortcutsOpen && (
        <KeyboardShortcutsModal
          isOpen
          onClose={closeShortcuts}
          triggerRef={shortcutsButtonRef}
        />
      )}

      <VideoControls
        playing={playing}
        currentTime={currentTime}
        duration={duration}
        volume={volume}
        muted={muted}
        speed={speed}
        quality={quality}
        videoQualities={videoQualities}
        subtitlesOn={subtitlesOn}
        isFullscreen={isFullscreen}
        autoplay={autoplay}
        visible={showControls}
        onPlayPause={togglePlayPause}
        onSeek={handleSeek}
        onVolumeChange={handleVolume}
        onMuteToggle={handleMute}
        onSpeedChange={handleSpeedChange}
        onQualityChange={handleQualityChange}
        onSubtitlesToggle={() => setSubtitlesOn((v) => !v)}
        onFullscreenToggle={toggleFullscreen}
        onAutoplayChange={onAutoplayChange}
        isPip={isPip}
        pipSupported={pipSupported}
        onPipToggle={togglePip}
      />
    </div>
  );
});

// ── Dynamic wrapper ───────────────────────────────────────────────
// The player is a heavy client component; load it lazily so it does not
// block the initial paint of the lesson sidebar. SSR is disabled because
// the player relies on browser-only APIs (fullscreen, sessionStorage).
const VideoPlayerLoading = () => (
  <div className="flex items-center justify-center bg-black rounded-lg aspect-video">
    <Loader2 className="w-10 h-10 text-white animate-spin" />
  </div>
);

// The cast keeps the ref forwarded to the <video> element typed, so callers
// (e.g. the notes panel, which stamps notes with the playback time) can use it.
export const VideoPlayer = dynamic(
  () => Promise.resolve({ default: VideoPlayerInner }),
  {
    ssr: false,
    loading: VideoPlayerLoading,
  }
) as unknown as React.ForwardRefExoticComponent<
  VideoPlayerProps & React.RefAttributes<HTMLVideoElement>
>;
