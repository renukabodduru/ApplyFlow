import { describe, expect, it } from "vitest";
import { computeAnalytics } from "../compute";

describe("computeAnalytics", () => {
  const fixedNow = new Date("2026-12-07T12:00:00Z");

  it("returns zeroes when there are no applications", () => {
    const summary = computeAnalytics([], [], fixedNow);
    expect(summary.totalApplications).toBe(0);
    expect(summary.interviewConversionRate).toBe(0);
    expect(summary.offerRate).toBe(0);
    expect(summary.responseRate).toBe(0);
    expect(summary.overTime).toHaveLength(30);
    expect(summary.monthlyActivity).toHaveLength(6);
  });

  it("computes real conversion, response, and offer rates excluding Saved", () => {
    const apps = [
      {
        id: "1",
        status: "Saved" as const,
        platform: "LinkedIn",
        applied_date: null,
        created_at: "2026-12-01T10:00:00Z",
      },
      {
        id: "2",
        status: "Applied" as const,
        platform: "LinkedIn",
        applied_date: "2026-12-02",
        created_at: "2026-12-02T10:00:00Z",
      },
      {
        id: "3",
        status: "Interview" as const,
        platform: "Company Website",
        applied_date: "2026-12-03",
        created_at: "2026-12-03T10:00:00Z",
      },
      {
        id: "4",
        status: "Offer" as const,
        platform: "Referral",
        applied_date: "2026-12-04",
        created_at: "2026-12-04T10:00:00Z",
      },
      {
        id: "5",
        status: "Rejected" as const,
        platform: "LinkedIn",
        applied_date: "2026-12-05",
        created_at: "2026-12-05T10:00:00Z",
      },
    ];

    // App 5 reached Interview earlier before being Rejected
    const events = [{ application_id: "5", to_status: "Interview" }];

    const summary = computeAnalytics(apps, events, fixedNow);

    expect(summary.totalApplications).toBe(5);
    // Submitted = 4 (ids 2,3,4,5). Reached interview = 3 (ids 3,4,5) => 75%
    expect(summary.interviewConversionRate).toBe(75);
    // Offer = 1 / 4 => 25%
    expect(summary.offerRate).toBe(25);
    // Response (ids 3,4,5) = 3 / 4 => 75%
    expect(summary.responseRate).toBe(75);
    expect(summary.byPlatform[0]).toEqual({ platform: "LinkedIn", count: 3 });
  });
});
