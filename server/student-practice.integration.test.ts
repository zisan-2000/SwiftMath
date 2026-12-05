import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { PrismaClient } from "@/lib/generated/prisma/client";
import { getStudentSession, submitPracticeSession } from "./practice";

const testDb = vi.hoisted(() => ({ client: null as PrismaClient | null }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({
  get prisma() {
    return testDb.client;
  },
}));
vi.mock("@/server/notifications", () => ({
  notifyStudentLevelUp: vi.fn(),
  notifyTeacherGroupBankBlocked: vi.fn(),
}));

const testUrl = process.env.CLASS_PERFORMANCE_TEST_DATABASE_URL;

describe.skipIf(!testUrl)(
  "Student practice submission with isolated PostgreSQL",
  () => {
    let db: PrismaClient;
    let student: { id: string; instituteId: string };
    let levelId: string;

    beforeAll(async () => {
      const url = new URL(testUrl!);
      if (
        !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
        !url.pathname.startsWith("/swiftmath_cp_regression_")
      ) {
        throw new Error(
          "Run this suite with the isolated PostgreSQL test runner.",
        );
      }
      db = new PrismaClient({
        adapter: new PrismaPg({ connectionString: url.toString() }),
      });
      testDb.client = db;
      const institute = await db.institute.create({
        data: {
          slug: `practice-stability-${randomUUID()}`,
          name: "Practice stability fixtures",
        },
      });
      const level = await db.level.create({
        data: {
          instituteId: institute.id,
          name: "Addition",
          operation: "ADDITION",
          orderIndex: 1,
          questionCount: 1,
          timeLimitSeconds: 60,
          passAccuracy: 100,
          termsPerQuestion: 2,
          minNumber: 0,
          maxNumber: 9,
        },
      });
      levelId = level.id;
      student = await db.user.create({
        data: {
          instituteId: institute.id,
          name: "Student fixture",
          email: `${randomUUID()}@fixture.invalid`,
          role: "STUDENT",
          currentLevelId: levelId,
        },
        select: { id: true, instituteId: true },
      });
    });

    afterAll(async () => {
      await db?.$disconnect();
    });

    function session(mode: "REVIEW" | "STANDARD", expiresAt: Date) {
      return db.practiceSession.create({
        data: {
          studentId: student.id,
          instituteId: student.instituteId,
          levelId,
          mode,
          expiresAt,
          totalQuestions: 1,
          questions: {
            create: { index: 0, prompt: "5 - 8", correctAnswer: -3 },
          },
        },
        include: { questions: true },
      });
    }

    it("serializes conflicting submissions and returns the winner's persisted result", async () => {
      const record = await session("REVIEW", new Date(Date.now() + 60_000));
      const questionId = record.questions[0].id;
      const outcomes = await Promise.all([
        submitPracticeSession(student, record.id, [
          { id: questionId, answer: -3 },
        ]),
        submitPracticeSession(student, record.id, [
          { id: questionId, answer: 99 },
        ]),
      ]);
      expect(
        outcomes.filter((outcome) => outcome.alreadySubmitted),
      ).toHaveLength(1);
      expect(outcomes[0].accuracy).toBe(outcomes[1].accuracy);
      const stored = await getStudentSession(
        student.id,
        record.id,
        student.instituteId,
      );
      expect(stored?.accuracy).toBe(outcomes[0].accuracy);
      expect(stored?.questions[0].studentAnswer).toBe(
        outcomes[0].accuracy === 100 ? -3 : 99,
      );
    });

    it("denies reads and writes through another institute, even with the same student ID", async () => {
      const record = await session("REVIEW", new Date(Date.now() + 60_000));
      const foreign = { ...student, instituteId: "different-institute" };
      expect(
        await getStudentSession(foreign.id, record.id, foreign.instituteId),
      ).toBeNull();
      await expect(
        submitPracticeSession(foreign, record.id, []),
      ).rejects.toThrow("Session not found.");
      expect(
        (await db.practiceSession.findUnique({ where: { id: record.id } }))
          ?.status,
      ).toBe("IN_PROGRESS");
    });

    it("uses the original server deadline even when the submitted answer is correct", async () => {
      const record = await session("STANDARD", new Date(Date.now() - 60_000));
      const result = await submitPracticeSession(student, record.id, [
        { id: record.questions[0].id, answer: -3 },
      ]);
      expect(result).toMatchObject({
        status: "EXPIRED",
        correctCount: 1,
        passed: false,
        leveledUp: false,
      });
    });
  },
);
