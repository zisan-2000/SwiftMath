import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PracticeMode, SessionStatus } from "@/lib/generated/prisma/enums";
import PracticeHomePage from "./page";

const mocks = vi.hoisted(() => ({
  profile: vi.fn(),
  history: vi.fn(),
  unfinished: vi.fn(),
  allowed: vi.fn(),
  access: vi.fn(),
  seconds: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/components/student/student-page-shell", () => ({
  StudentPageShell: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock("@/lib/prisma", () => ({ prisma: { user: { findUnique: mocks.profile } } }));
vi.mock("@/server/student-page", () => ({
  loadStudentPageContext: async () => ({ student: { id: "student", instituteId: "institute", role: "STUDENT" }, institute: null }),
}));
vi.mock("@/server/practice", () => ({
  listRecentSessions: mocks.history,
  getStudentInProgressSession: mocks.unfinished,
}));
vi.mock("@/server/permissions", () => ({ can: mocks.allowed }));
vi.mock("@/server/level-access", () => ({ checkStudentLevelAccess: mocks.access }));
vi.mock("@/server/teacher", () => ({ resolveStudentPracticeTimeLimit: mocks.seconds }));
vi.mock("./actions", () => ({ startSessionAction: vi.fn() }));

async function render(searchParams: { locked?: string; bank?: string; start?: string } = {}) {
  return renderToStaticMarkup(await PracticeHomePage({ searchParams: Promise.resolve(searchParams) }));
}

describe("Practice Center action availability", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.profile.mockResolvedValue({
      academicLevel: { name: "Foundation" },
      currentLevel: { id: "level", name: "Addition II", questionCount: 10, timeLimitSeconds: 120, passAccuracy: 75 },
    });
    mocks.history.mockResolvedValue([]);
    mocks.unfinished.mockResolvedValue(null);
    mocks.allowed.mockResolvedValue(true);
    mocks.access.mockResolvedValue({ allowed: true, message: null });
    mocks.seconds.mockResolvedValue(75);
  });

  it("offers the three modes in one form with effective practice and challenge conditions", async () => {
    const html = await render();
    expect(html.match(/<form\b/g)).toHaveLength(1);
    for (const mode of ["standard", "challenge", "review"]) {
      expect(html).toMatch(new RegExp(`<button(?=[^>]*name="mode")(?=[^>]*value="${mode}")[^>]*>`));
    }
    expect(html).toContain("Group timer");
    expect(html).toContain("1 min 15 s");
    expect(html).toContain("56 s");
    expect(html).toContain("85%");
    expect(html).toContain("Untimed");
    expect(html).toContain("Foundation");
    expect(mocks.seconds).toHaveBeenCalledWith("student", "level", 120);
  });

  it.each([
    [PracticeMode.STANDARD, "Resume practice"],
    [PracticeMode.CHALLENGE, "Resume challenge"],
    [PracticeMode.REVIEW, "Resume review"],
    [PracticeMode.EXAM, "Resume exam"],
  ])("resumes an unfinished %s session even if it is outside the recent history", async (mode, label) => {
    mocks.unfinished.mockResolvedValue({ id: "unfinished", mode, expiresAt: new Date(Date.now() + 60_000), level: { name: "Addition II" } });

    const html = await render();
    expect(html).toContain('href="/student/practice/unfinished"');
    expect(html).toContain(label);
    expect(html).not.toContain('name="mode"');
  });

  it("protects a locked level even when the access checker has no message", async () => {
    mocks.access.mockResolvedValue({ allowed: false, message: null });
    const html = await render();
    expect(html).toContain("Level locked");
    expect(html).not.toContain('name="mode"');
  });

  it("shows the assignment empty state without calculating a timer", async () => {
    mocks.profile.mockResolvedValue({ currentLevel: null });
    const html = await render();
    expect(html).toContain("No level assigned yet");
    expect(html).not.toContain('name="mode"');
    expect(mocks.seconds).not.toHaveBeenCalled();
  });

  it("keeps history for a student without start permission and labels expired results", async () => {
    mocks.allowed.mockResolvedValue(false);
    mocks.history.mockResolvedValue([{
      id: "previous", mode: PracticeMode.STANDARD, status: SessionStatus.EXPIRED, accuracy: 60,
      passed: false, leveledUp: false, createdAt: new Date("2026-10-25T14:00:00Z"),
      levelId: "level", level: { name: "Addition II" },
    }]);
    const html = await render();
    expect(html).toContain("Practice unavailable");
    expect(html).toContain("Time expired");
    expect(html).toContain('href="/student/practice/previous"');
    expect(html).not.toContain('name="mode"');
  });

  it("gives recoverable feedback after a failed start while preserving access to practice", async () => {
    const html = await render({ start: "failed" });
    expect(html).toContain('role="alert"');
    expect(html).toContain("We could not open your practice session");
    expect(html).toContain('name="mode"');
  });
});
