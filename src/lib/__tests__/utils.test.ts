import { describe, expect, it } from "vitest";
import {
  formatBytes,
  formatDate,
  formatRelativeTime,
  formatShortDate,
  getTodayISODate,
  isDateOverdue,
  isDateToday,
  safeExternalUrl,
} from "../utils";

describe("Utility Helpers", () => {
  it("formats dates and short dates safely", () => {
    expect(formatDate(null)).toBe("—");
    expect(formatDate("invalid-date")).toBe("—");
    expect(formatDate("2026-12-08")).toContain("2026");
    expect(formatShortDate("2026-12-08")).toContain("Dec");
    expect(formatShortDate(undefined)).toBe("—");
  });

  it("formats relative times cleanly", () => {
    const now = Date.now();
    expect(formatRelativeTime(new Date(now - 10_000).toISOString())).toBe(
      "Just now"
    );
    expect(formatRelativeTime(new Date(now - 5 * 60_000).toISOString())).toBe(
      "5m ago"
    );
    expect(
      formatRelativeTime(new Date(now - 3 * 3600_000).toISOString())
    ).toBe("3h ago");
    expect(
      formatRelativeTime(new Date(now - 2 * 86400_000).toISOString())
    ).toBe("2d ago");
    expect(formatRelativeTime("invalid")).toBe("");
  });

  it("evaluates overdue and today dates accurately", () => {
    const today = getTodayISODate();
    expect(isDateToday(today)).toBe(true);
    expect(isDateToday("2000-01-01")).toBe(false);
    expect(isDateOverdue("2000-01-01", false)).toBe(true);
    expect(isDateOverdue("2000-01-01", true)).toBe(false);
    expect(isDateOverdue("2099-12-31", false)).toBe(false);
  });

  it("formats file byte sizes", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2.0 KB");
    expect(formatBytes(2 * 1024 * 1024)).toBe("2.00 MB");
  });

  it("allows only http/https external URLs", () => {
    expect(safeExternalUrl("https://unstop.com/jobs/123")).toBe(
      "https://unstop.com/jobs/123"
    );
    expect(safeExternalUrl("http://localhost:3000/test")).toBe(
      "http://localhost:3000/test"
    );
    expect(safeExternalUrl("javascript:alert(1)")).toBeNull();
    expect(safeExternalUrl("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(safeExternalUrl("not-a-url")).toBeNull();
    expect(safeExternalUrl(null)).toBeNull();
  });
});
