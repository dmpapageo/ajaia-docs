// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { formatRelativeTime } from "./relative-time";

const now = new Date("2026-03-10T12:00:00Z");
const ago = (ms: number) => new Date(now.getTime() - ms);

describe("formatRelativeTime", () => {
  it("says just now under a minute", () => {
    expect(formatRelativeTime(ago(20_000), now)).toBe("just now");
  });
  it("uses minutes, hours and days", () => {
    expect(formatRelativeTime(ago(5 * 60_000), now)).toBe("5 minutes ago");
    expect(formatRelativeTime(ago(60 * 60_000), now)).toBe("1 hour ago");
    expect(formatRelativeTime(ago(3 * 24 * 3600_000), now)).toBe("3 days ago");
  });
  it("falls back to a date after a week", () => {
    expect(formatRelativeTime(ago(30 * 24 * 3600_000), now)).toBe("Feb 8, 2026");
  });
});
