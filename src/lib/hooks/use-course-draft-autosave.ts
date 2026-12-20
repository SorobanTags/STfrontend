'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export const COURSE_DRAFT_STORAGE_KEY = 'sorobanlard_course_draft';

export interface CourseDraftEnvelope<T> {
  step: number;
  data: T;
  savedAt: number;
}

export interface UseCourseDraftAutosaveOptions<T> {
  /** Current wizard step, persisted alongside the form data. */
  step: number;
  /** Form data to persist. Must be JSON-serialisable (File objects are dropped). */
  data: T;
  /** Debounce window in ms. Defaults to 1500. */
  delay?: number;
  /** Storage key. Defaults to COURSE_DRAFT_STORAGE_KEY. */
  storageKey?: string;
  /** Set to false to suspend autosave (e.g. while publishing). */
  enabled?: boolean;
}

export interface UseCourseDraftAutosaveResult<T> {
  /** The draft found in storage on mount, or null when there is none. */
  restored: CourseDraftEnvelope<T> | null;
  /** True once a draft has been written to storage. */
  saved: boolean;
  /** Timestamp (ms) of the last successful save, or null. */
  savedAt: number | null;
  /** Force an immediate save, bypassing the debounce. */
  saveNow: () => void;
  /** Remove the draft from storage and reset the saved state. */
  clearDraft: () => void;
}

function readDraft<T>(storageKey: string): CourseDraftEnvelope<T> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CourseDraftEnvelope<T>;
    if (!parsed || typeof parsed !== 'object' || !('data' in parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Persists in-progress course creation data to localStorage automatically.
 *
 * The draft is written on a debounce whenever `data` or `step` changes, and
 * flushed synchronously when the page is hidden or unloaded so a refresh or
 * tab close never loses the last keystrokes.
 */
export function useCourseDraftAutosave<T>({
  step,
  data,
  delay = 1500,
  storageKey = COURSE_DRAFT_STORAGE_KEY,
  enabled = true,
}: UseCourseDraftAutosaveOptions<T>): UseCourseDraftAutosaveResult<T> {
  const [restored, setRestored] = useState<CourseDraftEnvelope<T> | null>(null);
  const [saved, setSaved] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  const latest = useRef({ step, data });
  latest.current = { step, data };

  // Read any existing draft once on mount.
  useEffect(() => {
    const draft = readDraft<T>(storageKey);
    if (draft) {
      setRestored(draft);
      setSaved(true);
      setSavedAt(draft.savedAt ?? null);
    }
  }, [storageKey]);

  const write = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      const envelope: CourseDraftEnvelope<T> = {
        step: latest.current.step,
        data: latest.current.data,
        savedAt: Date.now(),
      };
      window.localStorage.setItem(storageKey, JSON.stringify(envelope));
      setSaved(true);
      setSavedAt(envelope.savedAt);
    } catch {
      // Storage full or unavailable (private mode) — autosave is best-effort.
    }
  }, [storageKey]);

  // Debounced autosave on every change.
  useEffect(() => {
    if (!enabled) return;
    const timer = window.setTimeout(write, delay);
    return () => window.clearTimeout(timer);
  }, [enabled, delay, step, data, write]);

  // Flush on tab hide / unload so nothing is lost.
  useEffect(() => {
    if (!enabled) return;
    const flush = () => write();
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [enabled, write]);

  const clearDraft = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
    setSaved(false);
    setSavedAt(null);
    setRestored(null);
  }, [storageKey]);

  return { restored, saved, savedAt, saveNow: write, clearDraft };
}
