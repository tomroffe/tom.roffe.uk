"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const WAIT_MS = 2500;
const RETRY_MS = 10_000;

export type SaveStatus =
  | "saved"
  | "unsaved"
  | "saving"
  | "offline" // tries again by itself
  | "rejected" // tries again after the next edit
  | "signed-out" // these three wait for the author
  | "blocked"
  | "conflict";

type Server<T> = { rev: number; value: T };
type Answer<T> = { rev?: number; error?: string; conflict?: Server<T> };

const WAITING: SaveStatus[] = ["signed-out", "blocked", "conflict"];

/**
 * Keeps `value` saved on the server. If that fails, a copy stays in this
 * browser and is offered the next time the page opens.
 */
export function useAutosave<T>({
  endpoint,
  initial,
  rev,
  storageKey,
}: {
  endpoint: string;
  initial: T;
  rev: number;
  storageKey: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [status, setStatusState] = useState<SaveStatus>("saved");
  const [error, setError] = useState("");
  const [recovered, setRecovered] = useState<T | null>(null);

  // What the timers and requests see: always current, unlike the state above.
  const now = useRef({
    value: initial,
    saved: initial,
    rev,
    status: "saved" as SaveStatus,
    theirs: null as Server<T> | null,
    timer: undefined as ReturnType<typeof setTimeout> | undefined,
    running: null as Promise<boolean> | null,
  });

  const setStatus = useCallback((next: SaveStatus, message = "") => {
    now.current.status = next;
    setStatusState(next);
    setError(message);
  }, []);

  const keepCopy = useCallback(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(now.current.value));
    } catch {
      // Private window or full storage: the page still warns before closing.
    }
  }, [storageKey]);
  const dropCopy = useCallback(() => {
    try {
      localStorage.removeItem(storageKey);
    } catch {}
  }, [storageKey]);

  const send = useCallback(
    async (keepVersion: boolean): Promise<boolean> => {
      const state = now.current;
      const sending = state.value;
      setStatus("saving");
      const failed = (next: SaveStatus, message: string) => {
        keepCopy();
        setStatus(next, message);
        return false;
      };
      let response: Response;
      let answer: Answer<T> | null;
      try {
        response = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ rev: state.rev, keepVersion, value: sending }),
        });
        answer = await response.json().catch(() => null);
      } catch {
        return failed("offline", "The server can't be reached.");
      }
      if (response.ok && answer?.rev !== undefined) {
        state.rev = answer.rev;
        state.saved = sending;
        dropCopy();
        setStatus(state.value === sending ? "saved" : "unsaved");
        return true;
      }
      if (response.status === 401) {
        return failed(
          "signed-out",
          "You are signed out. Sign in in another tab, then press Save.",
        );
      }
      if (response.status === 403) {
        return failed(
          "blocked",
          "The firewall refused this text, so autosave has stopped. It is probably an example that looks like an attack. Your text is kept in this browser. Change that part, then press Save.",
        );
      }
      if (response.status === 409 && answer?.conflict) {
        state.theirs = answer.conflict;
        return failed("conflict", answer.error ?? "");
      }
      if (response.status < 500 && answer?.error) {
        return failed("rejected", answer.error);
      }
      return failed("offline", "The server could not save this.");
    },
    [dropCopy, endpoint, keepCopy, setStatus],
  );

  /** Saves now. With `keepVersion` it is also added to the history. */
  const save = useCallback(
    async (keepVersion = false): Promise<boolean> => {
      const state = now.current;
      clearTimeout(state.timer);
      while (state.running) await state.running;
      if (state.status === "conflict") return false;
      if (!keepVersion && state.value === state.saved) return true;
      state.running = send(keepVersion);
      const ok = await state.running;
      state.running = null;
      return ok;
    },
    [send],
  );

  useEffect(() => {
    const state = now.current;
    clearTimeout(state.timer);
    if (status === "unsaved") {
      state.timer = setTimeout(() => void save(), WAIT_MS);
    } else if (status === "offline") {
      state.timer = setTimeout(() => void save(), RETRY_MS);
    }
    return () => clearTimeout(state.timer);
  }, [status, value, save]);

  const update = useCallback(
    (change: T | ((current: T) => T)) => {
      const state = now.current;
      state.value =
        typeof change === "function"
          ? (change as (current: T) => T)(state.value)
          : change;
      setValue(state.value);
      if (WAITING.includes(state.status)) keepCopy();
      else if (state.status !== "saving") setStatus("unsaved");
    },
    [keepCopy, setStatus],
  );

  /** Takes over what the server has, for example after publishing. */
  const adopt = useCallback(
    (nextRev: number, nextValue?: T) => {
      const state = now.current;
      state.rev = nextRev;
      if (nextValue !== undefined) {
        state.value = state.saved = nextValue;
        setValue(nextValue);
        dropCopy();
      }
      setStatus(state.value === state.saved ? "saved" : "unsaved");
    },
    [dropCopy, setStatus],
  );

  const resolveConflict = useCallback(
    (keep: "mine" | "theirs") => {
      const { theirs } = now.current;
      if (!theirs) return;
      now.current.theirs = null;
      if (keep === "theirs") {
        adopt(theirs.rev, theirs.value);
      } else {
        now.current.rev = theirs.rev;
        setStatus("unsaved");
        void save(true);
      }
      router.refresh();
    },
    [adopt, router, save, setStatus],
  );

  // On opening and on returning to the tab: pick up changes made elsewhere,
  // unless there is something here that is not saved yet.
  useEffect(() => {
    const state = now.current;
    const clean = () =>
      state.status === "saved" && !state.running && state.value === state.saved;
    const check = async () => {
      if (document.visibilityState !== "visible" || !clean()) return;
      try {
        const response = await fetch(endpoint);
        if (!response.ok) return;
        const server: Server<T> = await response.json();
        if (!clean() || server.rev === state.rev) return;
        adopt(server.rev, server.value);
        router.refresh();
      } catch {
        // Offline: saving will report it.
      }
    };
    const start = async () => {
      // Read first, because adopting a newer version removes the copy.
      let copy: T | null = null;
      try {
        copy = JSON.parse(localStorage.getItem(storageKey) ?? "null");
      } catch {}
      await check();
      if (copy && JSON.stringify(copy) !== JSON.stringify(state.value)) {
        setRecovered(copy);
      }
    };
    void start();
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (state.value !== state.saved) {
        keepCopy();
        event.preventDefault();
      }
    };
    window.addEventListener("focus", check);
    window.addEventListener("beforeunload", beforeUnload);
    return () => {
      window.removeEventListener("focus", check);
      window.removeEventListener("beforeunload", beforeUnload);
      // Moving to another admin page.
      if (state.value !== state.saved && !WAITING.includes(state.status)) {
        void save();
      }
    };
  }, [adopt, endpoint, keepCopy, router, save, storageKey]);

  return {
    value,
    update,
    status,
    error,
    save,
    adopt,
    resolveConflict,
    /** The current revision, for actions that must not run on stale data. */
    currentRev: () => now.current.rev,
    recovered,
    recover: (use: boolean) => {
      if (use && recovered) update(recovered);
      else dropCopy();
      setRecovered(null);
    },
  };
}

export type Autosave<T> = ReturnType<typeof useAutosave<T>>;
