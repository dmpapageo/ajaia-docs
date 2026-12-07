"use client";

import { useCallback, useEffect, useState } from "react";

export type SaveResult = { ok: true } | { ok: false; error: string };
/** dirty: edits waiting for the debounce; saving: request in flight. */
export type SaveStatus = "saved" | "dirty" | "saving" | "error";

type Options<T> = {
  save: (value: T) => Promise<SaveResult>;
  delay: number;
  onStatus?: (status: SaveStatus) => void;
};

/**
 * Framework-free debounced saver. One save in flight at a time; edits made
 * during a save are saved right after it. A failed value is kept so retry()
 * resends it (unless newer edits replaced it).
 */
export function createAutosaver<T>({ save, delay, onStatus }: Options<T>) {
  let status: SaveStatus = "saved";
  let pending: { value: T } | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let inFlight: Promise<void> | null = null;

  const setStatus = (next: SaveStatus) => {
    if (next === status) return;
    status = next;
    onStatus?.(next);
  };

  const clearTimer = () => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
  };

  async function run(value: T) {
    setStatus("saving");
    let result: SaveResult;
    try {
      result = await save(value);
    } catch {
      result = { ok: false, error: "Couldn't save" };
    }
    inFlight = null;
    if (!result.ok) {
      pending ??= { value };
      setStatus("error");
      return;
    }
    if (pending) {
      setStatus("dirty");
      await flush();
    } else {
      setStatus("saved");
    }
  }

  function flush(): Promise<void> {
    clearTimer();
    if (inFlight) return inFlight;
    if (!pending) return Promise.resolve();
    const { value } = pending;
    pending = null;
    inFlight = run(value);
    return inFlight;
  }

  return {
    schedule(value: T) {
      pending = { value };
      if (!inFlight) setStatus("dirty");
      clearTimer();
      timer = setTimeout(() => void flush(), delay);
    },
    flush,
    retry: flush,
    getStatus: () => status,
    hasUnsavedChanges: () => pending !== null || inFlight !== null,
    cancel: clearTimer,
  };
}

export type Autosaver<T> = ReturnType<typeof createAutosaver<T>>;

/**
 * React binding: exposes the status, and flushes pending edits on unmount
 * and when the tab is closed (also asking the browser to warn).
 */
export function useAutosave<T>(save: (value: T) => Promise<SaveResult>, delay = 800) {
  const [status, setStatus] = useState<SaveStatus>("saved");
  // One autosaver per mount; it always calls the latest `save` passed in.
  const [{ saver, setSave }] = useState(() => {
    let latest = save;
    return {
      saver: createAutosaver<T>({ save: (v) => latest(v), delay, onStatus: setStatus }),
      setSave: (next: typeof save) => {
        latest = next;
      },
    };
  });
  useEffect(() => setSave(save), [setSave, save]);

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!saver.hasUnsavedChanges()) return;
      void saver.flush();
      e.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      void saver.flush();
    };
  }, [saver]);

  const schedule = useCallback((value: T) => saver.schedule(value), [saver]);
  const retry = useCallback(() => saver.retry(), [saver]);
  return { status, schedule, retry, flush: saver.flush };
}
