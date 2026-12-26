"use client";

import { useMemo, useSyncExternalStore } from "react";
import { PROGRESS_KEY, parseProgress, type Progress } from "./progress";

const CHANGED = "skillverse-progress";

function read(): string | null {
  try {
    return localStorage.getItem(PROGRESS_KEY);
  } catch {
    return null; // Storage can be blocked; the game still works without saved progress.
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGED, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGED, onChange);
  };
}

export function useProgress(): Progress {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  return useMemo(() => parseProgress(raw), [raw]);
}

export function updateProgress(change: (progress: Progress) => Progress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(change(parseProgress(read()))));
    window.dispatchEvent(new Event(CHANGED));
  } catch {
    // Blocked or full storage: skip saving.
  }
}
