import { describe, it, expect, vi } from "vitest";

// Mock the DB layer
const sqlMock = vi.fn();
vi.mock("@/lib/db", () => ({
  sql: (...args: any[]) => sqlMock(...args),
}));

// Mock cache to just execute the function
vi.mock("next/cache", () => ({
  unstable_cache: (fn: any) => fn,
}));

import { getDashboardStats, DashboardStats } from "@/lib/db/stats";

describe("Stats Aggregation", () => {
  it("calculates growth correctly", async () => {
    // Mock return values for the 7 parallel queries
    // users, usersLast7, usersPrev7, polls, pollsActive, votes, votesToday
    sqlMock
      .mockResolvedValueOnce([{ count: "100" }]) // usersTotal
      .mockResolvedValueOnce([{ count: "110" }]) // usersLast7 (Wait, logic in stats.ts uses intervals differently)
      // Let's re-read logic:
      // usersLast7 = count where created > now - 7 days (New Users in last 7 days)
      // usersPrev7 = count where created > now - 14 days and <= now - 7 days (New Users in prev 7 days)

      .mockResolvedValueOnce([{ count: "10" }]) // usersLast7
      .mockResolvedValueOnce([{ count: "5" }]) // usersPrev7
      .mockResolvedValueOnce([{ count: "50" }]) // pollsTotal
      .mockResolvedValueOnce([{ count: "20" }]) // pollsActive
      .mockResolvedValueOnce([{ count: "500" }]) // votesTotal
      .mockResolvedValueOnce([{ count: "50" }]); // votesToday

    const stats = await getDashboardStats();

    expect(stats.usersTotal).toBe(100);
    // Growth: (10 - 5) / 5 * 100 = 100%
    expect(stats.usersGrowth).toBe(100);
    expect(stats.pollsTotal).toBe(50);
    expect(stats.pollsActive).toBe(20);
    expect(stats.pollsClosed).toBe(30);
  });

  it("handles zero division in growth", async () => {
    sqlMock
      .mockResolvedValueOnce([{ count: "100" }])
      .mockResolvedValueOnce([{ count: "10" }]) // Last 7
      .mockResolvedValueOnce([{ count: "0" }]) // Prev 7 (Zero!)
      .mockResolvedValueOnce([{ count: "50" }])
      .mockResolvedValueOnce([{ count: "20" }])
      .mockResolvedValueOnce([{ count: "500" }])
      .mockResolvedValueOnce([{ count: "50" }]);

    const stats = await getDashboardStats();
    expect(stats.usersGrowth).toBe(100); // Logic handles 0 -> 100%
  });
});
