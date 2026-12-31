import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cachedRead, clearPublicReads } from "@/lib/public-read";

vi.mock("next/server", () => ({ connection: async () => {} }));

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv("DATABASE_URL", "postgres://unused");
  vi.spyOn(console, "error").mockImplementation(() => {});
  clearPublicReads();
});
afterEach(() => {
  vi.advanceTimersByTime(60_000); // past the wait after a failure
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const wait = (seconds: number) => vi.advanceTimersByTime(seconds * 1000);

it("never returns a value older than a minute", async () => {
  let n = 0;
  const read = async () => (await cachedRead("a", async () => ++n))?.value;
  expect(await read()).toBe(1);
  wait(59);
  expect(await read()).toBe(1);
  wait(2);
  expect(await read()).toBe(2);
  clearPublicReads();
  expect(await read()).toBe(3);
});

it("uses the last value during an outage, and asks again later", async () => {
  const load = vi.fn(async () => "ok");
  await cachedRead("b", load);
  wait(61);
  load.mockRejectedValue(new Error("down"));
  expect(await cachedRead("b", load)).toMatchObject({ value: "ok" });
  await cachedRead("b", load);
  expect(load).toHaveBeenCalledTimes(2);
  expect(await cachedRead("never seen", load)).toBeNull();
  load.mockResolvedValue("back");
  wait(11);
  expect(await cachedRead("b", load)).toEqual({ value: "back" });
});

it("does not keep a value that was replaced while loading", async () => {
  let finish = (_value: string) => {};
  const slow = cachedRead(
    "c",
    () => new Promise<string>((resolve) => (finish = resolve)),
  );
  await vi.advanceTimersByTimeAsync(0);
  clearPublicReads();
  finish("old");
  await slow;
  expect((await cachedRead("c", async () => "new"))?.value).toBe("new");
});
