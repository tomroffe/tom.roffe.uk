import { expect, it } from "vitest";
import { fromLondonInput, toLondonInput } from "@/lib/time";
import { describeUserAgent } from "@/lib/user-agent";

const iso = (text: string) => fromLondonInput(text)?.toISOString();

it("reads London times in winter and summer", () => {
  expect(iso("2027-01-15T09:30")).toBe("2027-01-15T09:30:00.000Z");
  expect(iso("2027-07-15T09:30")).toBe("2027-07-15T08:30:00.000Z");
  expect(toLondonInput("2027-07-15T08:30:00Z")).toBe("2027-07-15T09:30");
  // The clocks go forward at 01:00 on 28 March 2027, so 01:30 never happens.
  expect(iso("2027-03-28T01:30")).toBe("2027-03-28T01:30:00.000Z");
});

it("refuses anything else", () => {
  for (const text of ["", "tomorrow", "2027-13-01T00:00", "2027-01-15"])
    expect(fromLondonInput(text), text).toBeNull();
});

it("names browsers", () => {
  const chrome =
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";
  expect(describeUserAgent(chrome)).toBe("Chrome on macOS");
  expect(describeUserAgent(`${chrome} Edg/140.0`)).toBe("Edge on macOS");
  expect(
    describeUserAgent(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Mobile/15E148 Safari/604.1",
    ),
  ).toBe("Safari on iPhone");
  expect(describeUserAgent(null)).toBe("Unknown device");
});
