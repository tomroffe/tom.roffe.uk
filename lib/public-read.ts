import "server-only";
import { connection } from "next/server";

// Database reads for public pages. Each server keeps its own copy for a
// minute, so the other one can be that far behind. Next.js's unstable_cache is
// not used because it hands out an expired copy once before refreshing it,
// which would hide a scheduled post from its first visitor.

const MAX_AGE_MS = 60_000;
// After a failure, stop asking for a while: otherwise every page would wait
// for the connection to time out.
const RETRY_AFTER_MS = 10_000;

type Entry = { at: number; value: unknown };
type State = { entries: Map<string, Entry>; version: number; failedAt: number };

// Global, because pages and actions can each get their own copy of a module.
const store = globalThis as { __publicReads?: State };
const state = (store.__publicReads ??= {
  entries: new Map(),
  version: 0,
  failedAt: 0,
});

/** Called after every change, so this server shows it at once. */
export function clearPublicReads(): void {
  state.version++;
  state.entries.clear();
  state.failedAt = 0; // the change was saved, so the database works
}

/** Runs a read without caching. Null means the database can't be reached. */
export async function attempt<T>(
  load: () => Promise<T>,
): Promise<{ value: T } | null> {
  await connection(); // never run while building
  if (!process.env.DATABASE_URL) return null;
  if (Date.now() - state.failedAt < RETRY_AFTER_MS) return null;
  try {
    return { value: await load() };
  } catch (error) {
    state.failedAt = Date.now();
    console.error("Database:", error instanceof Error ? error.message : error);
    return null;
  }
}

/** The same, cached. During an outage the last known value is used. */
export async function cachedRead<T>(
  key: string,
  load: () => Promise<T>,
): Promise<{ value: T } | null> {
  const entry = state.entries.get(key) as { at: number; value: T } | undefined;
  if (entry && Date.now() - entry.at < MAX_AGE_MS) return entry;
  const { version } = state;
  const at = Date.now();
  const result = await attempt(load);
  if (!result) return entry ?? null;
  // Not kept if something was published while this was loading.
  if (version === state.version) {
    state.entries.set(key, { at, value: result.value });
  }
  return result;
}
