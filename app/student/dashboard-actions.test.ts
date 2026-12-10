import { isValidElement, type ReactElement, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import StudentDashboardPage from "./page";

const mocks = vi.hoisted(() => ({
  profile: vi.fn(),
  practice: vi.fn(),
  session: vi.fn(),
  exam: vi.fn(),
  rank: vi.fn(),
  gamification: vi.fn(),
  classes: vi.fn(),
  homework: vi.fn(),
  access: vi.fn(),
  sync: vi.fn(),
  startExam: vi.fn(),
  startPractice: vi.fn(),
  mission: vi.fn(),
  permission: vi.fn(),
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: mocks.profile },
  },
}));
vi.mock("@/server/student-page", () => ({
  loadStudentPageContext: async () => ({
    student: {
      id: "student-a",
      instituteId: "institute-a",
      name: "Student",
      role: "STUDENT",
    },
    institute: null,
  }),
}));
vi.mock("@/server/analytics", () => ({
  getStudentPracticeAnalytics: mocks.practice,
}));
vi.mock("@/server/student-daily-mission", () => ({ findStudentDailyMission: mocks.mission }));
vi.mock("@/server/permissions", () => ({ can: mocks.permission }));
vi.mock("@/server/practice", () => ({
  getStudentInProgressSession: mocks.session,
}));
vi.mock("@/server/scheduled-exam", () => ({
  getStudentPendingScheduledExam: mocks.exam,
}));
vi.mock("@/server/ranking", () => ({ getStudentInstituteRank: mocks.rank }));
vi.mock("@/server/student-gamification", () => ({
  getStudentGamificationSummary: mocks.gamification,
}));
vi.mock("@/server/student-dashboard-homework", () => ({
  getStudentDashboardHomework: mocks.homework,
}));
vi.mock("@/server/level-access", () => ({ checkStudentLevelAccess: mocks.access }));
vi.mock("@/server/class-performance", () => ({
  getOwnClassPerformanceHistory: mocks.classes,
}));
vi.mock("@/server/notifications", () => ({
  syncStudentScheduledExamNotifications: mocks.sync,
}));
vi.mock("@/app/student/actions", () => ({ startExamAction: mocks.startExam }));
vi.mock("@/app/student/practice/actions", () => ({
  startSessionAction: mocks.startPractice,
}));
vi.mock("@/components/student/student-page-shell", () => ({
  StudentPageShell: () => null,
}));
vi.mock("@/components/pwa/install-app-button", () => ({
  InstallAppButton: () => null,
}));

function descendants(node: ReactNode): ReactElement<Record<string, unknown>>[] {
  if (Array.isArray(node)) return node.flatMap(descendants);
  if (!isValidElement<Record<string, unknown>>(node)) return [];
  return [node, ...descendants(node.props.children as ReactNode)];
}
async function nextAction() {
  const page = await StudentDashboardPage({
    searchParams: Promise.resolve({}),
  });
  const view = descendants(page).find((node) => "nextAction" in node.props)!;
  return descendants(view.props.nextAction as ReactNode);
}
beforeEach(() => {
  vi.clearAllMocks();
  mocks.profile.mockResolvedValue({
    currentLevel: { id: "level-a", name: "Addition I" },
    academicLevel: { name: "Academic I" },
    group: { name: "Group A" },
  });
  mocks.practice.mockResolvedValue({});
  mocks.session.mockResolvedValue(null);
  mocks.exam.mockResolvedValue(null);
  mocks.rank.mockResolvedValue({ rank: null });
  mocks.gamification.mockResolvedValue({});
  mocks.classes.mockResolvedValue({});
  mocks.homework.mockResolvedValue([]);
  mocks.mission.mockResolvedValue(null);
  mocks.permission.mockResolvedValue(true);
  mocks.access.mockResolvedValue({ allowed: true, message: null });
});
describe("student dashboard preserves next-action workflow", () => {
  it("posts a fresh practice to the existing server action", async () => {
    const nodes = await nextAction();
    expect(nodes.find((node) => node.type === "form")?.props.action).toBe(
      mocks.startPractice,
    );
    expect(mocks.startPractice).not.toHaveBeenCalled();
  });
  it("withholds start actions when the student lacks the matching permission", async () => {
    mocks.permission.mockResolvedValue(false);
    expect((await nextAction()).some((node) => node.type === "form")).toBe(false);

    mocks.exam.mockResolvedValue({
      id: "exam-a",
      title: "Scheduled assessment",
      inProgressSessionId: null,
      level: { name: "Addition I", passAccuracy: 80 },
      closesAt: new Date("2026-12-10T08:00:00Z"),
    });
    expect((await nextAction()).some((node) => node.type === "form")).toBe(false);
  });
  it("resumes the actual in-progress practice instead of starting another", async () => {
    mocks.session.mockResolvedValue({
      id: "active-practice",
      mode: "REVIEW",
      level: { name: "Addition I" },
    });
    const nodes = await nextAction();
    expect(
      nodes.some(
        (node) => node.props.href === "/student/practice/active-practice",
      ),
    ).toBe(true);
    expect(nodes.some((node) => node.type === "form")).toBe(false);
  });
  it("posts the selected scheduled exam ID to the existing exam action", async () => {
    mocks.exam.mockResolvedValue({
      id: "exam-a",
      title: "Assessment",
      level: { name: "Addition I", passAccuracy: 75 },
      closesAt: new Date("2026-11-20"),
      inProgressSessionId: null,
    });
    const nodes = await nextAction();
    expect(nodes.find((node) => node.type === "form")?.props.action).toBe(
      mocks.startExam,
    );
    expect(nodes.find((node) => node.type === "input")?.props.value).toBe(
      "exam-a",
    );
  });
  it("blocks a new exam behind unfinished non-exam practice", async () => {
    mocks.session.mockResolvedValue({
      id: "active-practice",
      mode: "STANDARD",
      level: { name: "Addition I" },
    });
    mocks.exam.mockResolvedValue({
      id: "exam-a",
      level: { name: "Addition I", passAccuracy: 75 },
      closesAt: new Date("2026-11-20"),
    });
    const nodes = await nextAction();
    expect(
      nodes.some(
        (node) => node.props.href === "/student/practice/active-practice",
      ),
    ).toBe(true);
    expect(nodes.some((node) => node.type === "form")).toBe(false);
  });
  it("resumes an existing exam through the original practice-session route", async () => {
    mocks.exam.mockResolvedValue({
      id: "exam-a",
      level: { name: "Addition I", passAccuracy: 75 },
      closesAt: new Date("2026-11-20"),
      inProgressSessionId: "active-exam",
    });
    const nodes = await nextAction();
    expect(
      nodes.some((node) => node.props.href === "/student/practice/active-exam"),
    ).toBe(true);
  });
  it("shows the existing prerequisite instead of posting a start action for a locked level", async () => {
    const message = "Pass Addition I before starting this level.";
    mocks.access.mockResolvedValue({ allowed: false, message });
    const nodes = await nextAction();
    expect(mocks.access).toHaveBeenCalledWith("student-a", "institute-a", "level-a");
    expect(nodes.some((node) => node.type === "form")).toBe(false);
    expect(nodes.some((node) => node.props.children === message)).toBe(true);
  });
  it("never offers start practice without an assigned sub-level and retains student-scoped reads", async () => {
    mocks.profile.mockResolvedValue({ currentLevel: null });
    const nodes = await nextAction();
    expect(nodes.some((node) => node.type === "form")).toBe(false);
    expect(mocks.classes).toHaveBeenCalledWith("student-a", "institute-a");
    expect(mocks.rank).toHaveBeenCalledWith("student-a", "institute-a");
    expect(mocks.practice).toHaveBeenCalledWith("student-a");
    expect(mocks.homework).toHaveBeenCalledWith("student-a", "institute-a", expect.any(Date));
    expect(mocks.access).not.toHaveBeenCalled();
  });
});
