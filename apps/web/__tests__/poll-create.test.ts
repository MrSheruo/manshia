import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock DB
const sqlMock = vi.fn();
vi.mock("@/lib/db", () => ({
  sql: (...args: any[]) => sqlMock(...args),
}));

// Mock Auth
const getSessionMock = vi.fn();
vi.mock("@/lib/auth", () => ({
  getSession: () => getSessionMock(),
}));

// Mock Cache
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

import { createPollAction } from "@/actions/polls";

describe("createPollAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fails if user is not admin", async () => {
    getSessionMock.mockResolvedValue({ role: "user" });
    const localFormData = new FormData();
    localFormData.append("title", "Test Poll");

    const res = await createPollAction(null, localFormData);
    expect(res.ok).toBe(false);
    expect(res.message).toContain("غير مصرح");
  });

  it("fails if title is too short", async () => {
    getSessionMock.mockResolvedValue({ role: "admin", id: "admin-1" });
    const localFormData = new FormData();
    localFormData.append("title", "Hi"); // Too short
    localFormData.append("options", "Opt 1");
    localFormData.append("options", "Opt 2");

    const res = await createPollAction(null, localFormData);
    expect(res.ok).toBe(false);
    expect(res.message).toContain("3 أحرف");
  });

  it("fails if fewer than 2 options", async () => {
    getSessionMock.mockResolvedValue({ role: "admin", id: "admin-1" });
    const localFormData = new FormData();
    localFormData.append("title", "Valid Title");
    localFormData.append("options", "Only One");

    const res = await createPollAction(null, localFormData);
    expect(res.ok).toBe(false);
    expect(res.message).toContain("أضف خيارين");
  });

  it("succeeds with valid data", async () => {
    getSessionMock.mockResolvedValue({ role: "admin", id: "admin-1" });
    const localFormData = new FormData();
    localFormData.append("title", "Valid Title");
    localFormData.append("options", "Option 1");
    localFormData.append("options", "Option 2");
    localFormData.append("vote_type", "single_choice");

    // Mock DB transaction start
    sqlMock.mockResolvedValueOnce([]); // BEGIN
    // Mock Insert Poll
    sqlMock.mockResolvedValueOnce([{ id: "poll-123" }]);
    // Mock Insert Options (loop)
    sqlMock.mockResolvedValue({});
    sqlMock.mockResolvedValue({});
    // Mock Audit
    sqlMock.mockResolvedValue({});
    // Mock Commit
    sqlMock.mockResolvedValue({});

    const res = await createPollAction(null, localFormData);
    expect(res.ok).toBe(true);
    expect((res as any).pollId).toBe("poll-123");
  });
});
