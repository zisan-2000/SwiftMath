import { randomUUID } from "node:crypto";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/lib/generated/prisma/client";
import { PERMISSIONS, FLASH_STAFF_PERMISSIONS } from "@/lib/permissions";
import { defaultSoundPolicy, soundPreset } from "@/lib/flash-sound";
import { FLASH_MIN_DELIVERY_GAP_MS, flashWindows, type FlashSetInput } from "@/lib/flash-anzan";

const ctx = vi.hoisted(() => ({ db: null as unknown as PrismaClient }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({
  get prisma() {
    return ctx.db;
  },
}));
const url = process.env.CLASS_PERFORMANCE_TEST_DATABASE_URL;
type Actor = { id: string; instituteId: string };
describe.skipIf(!url)(
  "Flash Anzan — isolated PostgreSQL authorization, scoring and concurrency",
  () => {
    let api: typeof import("./flash-anzan"),
      teacher: Actor,
      peer: Actor,
      outsider: Actor,
      foreign: Actor,
      admin: Actor,
      student: Actor,
      otherStudent: Actor,
      groupId: string,
      levelId: string,
      nextId: string,
      setId: string,
      recipientId: string,
      assignmentId: string;
    const config: FlashSetInput = {
      name: "Daily Flash Practice",
      numberIntervalMs: 1600,
      answerDurationMs: 10000,
      questionGapMs: 5000,
      answerMode: "END",
      soundEnabled: true,
      questions: [{ terms: [4, -2, 7, -1] }, { terms: [5, -3, 7, -2] }],
    };
    const db = () => ctx.db;
    beforeAll(async () => {
      const parsed = new URL(url!);
      if (
        !["127.0.0.1", "localhost", "[::1]"].includes(parsed.hostname) ||
        !/^\/swiftmath_cp_regression_\d+$/.test(parsed.pathname)
      )
        throw Error("Disposable local database required");
      ctx.db = new PrismaClient({
        adapter: new PrismaPg({ connectionString: url! }),
      });
      api = await import("./flash-anzan");
    });
    beforeEach(async () => {
      vi.stubEnv("FLASH_ANZAN_ENABLED", "true");
      vi.stubEnv("BETTER_AUTH_SECRET", "synthetic-flash-playback-integration-key");
      const institute = await db().institute.create({
        data: { name: "Flash synthetic institute", slug: randomUUID() },
      });
      const foreignInstitute = await db().institute.create({
        data: { name: "Other synthetic institute", slug: randomUUID() },
      });
      async function user(
        role: "TEACHER" | "ADMIN" | "STUDENT",
        instituteId = institute.id,
      ) {
        return db().user.create({
          data: {
            name: role,
            email: `${randomUUID()}@flash.invalid`,
            role,
            instituteId,
          },
        });
      }
      teacher = await user("TEACHER");
      peer = await user("TEACHER");
      outsider = await user("TEACHER");
      foreign = await user("TEACHER", foreignInstitute.id);
      admin = await user("ADMIN");
      student = await user("STUDENT");
      otherStudent = await user("STUDENT");
      const group = await db().group.create({
        data: {
          name: "Flash group",
          instituteId: institute.id,
          teacherAssignments: {
            create: [teacher, peer].map((t) => ({ teacherId: t.id })),
          },
        },
      });
      groupId = group.id;
      await db().user.updateMany({
        where: { id: { in: [student.id, otherStudent.id] } },
        data: { groupId },
      });
      const academic = await db().academicLevel.create({
        data: { instituteId: institute.id, name: "Academic 4", orderIndex: 4 },
      });
      const practice = await db().level.create({
        data: {
          instituteId: institute.id,
          name: "Practice 7",
          orderIndex: 7,
          questionCount: 2,
          timeLimitSeconds: 60,
          passAccuracy: 80,
          operation: "ADDITION",
          termsPerQuestion: 2,
          minNumber: 1,
          maxNumber: 9,
        },
      });
      await db().user.update({
        where: { id: student.id },
        data: { academicLevelId: academic.id, currentLevelId: practice.id },
      });
      levelId = await api.saveFlashLevel(teacher, {
        name: "Flash 1",
        orderIndex: 1,
        isActive: true,
        minAccuracy: 80,
        requiredPasses: 2,
        consecutive: true,
        minQuestions: 2,
        maxIntervalMs: 2000,
        requiresApproval: false,
      });
      nextId = await api.saveFlashLevel(teacher, {
        name: "Flash 2",
        orderIndex: 2,
        isActive: true,
        minAccuracy: 85,
        requiredPasses: 2,
        consecutive: true,
        minQuestions: 2,
        maxIntervalMs: 1600,
        requiresApproval: false,
      });
      setId = (await api.saveFlashSet(teacher, config, { publish: true })).id;
      assignmentId = await api.assignFlashSet(teacher, {
        setId,
        levelId,
        groupId,
        opensAt: new Date(Date.now() - 3600000).toISOString(),
        attemptLimit: 5,
      });
      recipientId = (
        await db().flashAnzanAssignmentRecipient.findUniqueOrThrow({
          where: {
            assignmentId_studentId: { assignmentId, studentId: student.id },
          },
        })
      ).id;
      vi.useFakeTimers({ toFake: ["Date"] });
    });
    afterEach(() => {
      vi.useRealTimers();
      vi.unstubAllEnvs();
    });
    afterAll(async () => {
      await db()?.$disconnect();
    });
    async function start(actor: Actor, recipient: string) {
      return (await api.startFlashAttempt(actor, recipient)).id;
    }
    async function answerAll(id: string, answers: (number | null)[] = [8, 7]) {
      const attempt = await db().flashAnzanAttempt.findUniqueOrThrow({
        where: { id },
      });
      for (const w of flashWindows(config)) {
        await playRound(id, attempt.startedAt, w, answers[w.position]);
      }
      vi.setSystemTime(attempt.expiresAt.getTime() + 10);
      return api.studentFlashState(student, id);
    }
    async function playRound(
      id: string, startedAt: Date, window: ReturnType<typeof flashWindows>[number],
      answer: number | null | undefined,
    ) {
      vi.setSystemTime(startedAt.getTime() + window.start);
      const state = await api.studentFlashState(student, id);
      expect(state.question?.position).toBe(window.position);
      const token = state.question?.playbackToken;
      expect(token).toMatch(/^[0-9a-f]{64}$/);
      vi.setSystemTime(startedAt.getTime() + window.answerStart + 100);
      const result = await api.studentFlashState(student, id,
        answer === undefined ? undefined : { position: window.position, answer },
        { position: window.position, token: token! });
      expect(result.playbackAcknowledged).toBe(window.position);
      return result;
    }
    it("captures group recipients and immutable questions/timing; edits do not affect assignments", async () => {
      expect(
        await db().flashAnzanAssignmentRecipient.count({
          where: { assignmentId },
        }),
      ).toBe(2);
      await api.saveFlashSet(
        teacher,
        { ...config, numberIntervalMs: 500, questions: [{ terms: [9, 9] }] },
        { id: setId, revision: 1, publish: true },
      );
      expect(
        (
          await db().flashAnzanAssignment.findUniqueOrThrow({
            where: { id: assignmentId },
          })
        ).snapshot,
      ).toMatchObject(config);
    });
    it("isolates individual recipients", async () => {
      const id = await api.assignFlashSet(teacher, {
        setId,
        levelId,
        groupId,
        studentId: student.id,
        opensAt: new Date(Date.now() - 1000).toISOString(),
        attemptLimit: 1,
      });
      expect(
        await db().flashAnzanAssignmentRecipient.count({
          where: { assignmentId: id },
        }),
      ).toBe(1);
    });
    it("rejects unassigned and cross-institute assignment", async () => {
      for (const actor of [outsider, foreign])
        await expect(
          api.assignFlashSet(actor, {
            setId,
            levelId,
            groupId,
            opensAt: new Date().toISOString(),
            attemptLimit: 1,
          }),
        ).rejects.toThrow();
    });
    it("protects fresh disabled account, tenant and DENY overrides", async () => {
      await db().user.update({
        where: { id: student.id },
        data: { isActive: false },
      });
      await expect(start(student, recipientId)).rejects.toThrow(/permission/);
      await db().user.update({
        where: { id: student.id },
        data: { isActive: true },
      });
      await db().userPermission.create({
        data: {
          userId: student.id,
          permission: PERMISSIONS.FLASH_START,
          effect: "DENY",
          grantedById: admin.id,
        },
      });
      await expect(start(student, recipientId)).rejects.toThrow(/permission/);
      await db().institute.update({
        where: { id: teacher.instituteId },
        data: { isActive: false },
      });
      await expect(api.getFlashSet(teacher, setId)).rejects.toThrow(
        /permission/,
      );
    });
    it("does not let an ALLOW override bypass role boundaries", async () => {
      await db().userPermission.create({
        data: {
          userId: student.id,
          permission: PERMISSIONS.FLASH_MANAGE,
          effect: "ALLOW",
          grantedById: admin.id,
        },
      });
      await expect(api.saveFlashSet(student, config)).rejects.toThrow(
        /permission/,
      );
    });
    it("allows a manage-only teacher into the studio without disclosing assignment results", async () => {
      for (const permission of FLASH_STAFF_PERMISSIONS.filter(
        (p) => p !== PERMISSIONS.FLASH_MANAGE,
      ))
        await db().userPermission.create({
          data: {
            userId: teacher.id,
            permission,
            effect: "DENY",
            grantedById: admin.id,
          },
        });
      const workspace = await api.flashWorkspace(teacher);
      expect(workspace.sets).toHaveLength(1);
      expect(workspace.assignments).toEqual([]);
      expect(workspace.groups).toEqual([]);
      expect(workspace.promotions).toEqual([]);
      await expect(api.saveFlashSet(teacher, config)).resolves.toHaveProperty(
        "id",
      );
    });
    it("keeps assignment controls available while a report DENY hides actual scores", async () => {
      await answerAll(await start(student, recipientId));
      await db().userPermission.create({
        data: {
          userId: teacher.id,
          permission: PERMISSIONS.FLASH_REPORT,
          effect: "DENY",
          grantedById: admin.id,
        },
      });
      const workspace = await api.flashWorkspace(teacher);
      expect(workspace.assignments).toHaveLength(1);
      expect(
        workspace.assignments[0].recipients.every(
          (r) => r.attempts.length === 0,
        ),
      ).toBe(true);
      await expect(api.getFlashSet(teacher, setId)).resolves.toHaveProperty(
        "id",
      );
    });
    it("preserves Flash assignment history in existing teacher and admin group-delete flows", async () => {
      await db().user.updateMany({
        where: { groupId },
        data: { groupId: null },
      });
      const teachers = await import("./teacher"),
        admins = await import("./admin");
      await expect(teachers.deleteGroup(teacher, groupId)).resolves.toEqual({
        ok: false,
        reason: "not-empty",
      });
      await expect(admins.deleteAdminGroup(admin, groupId)).resolves.toEqual({
        ok: false,
        reason: "not-empty",
      });
      expect(
        await db().flashAnzanAssignment.count({ where: { id: assignmentId } }),
      ).toBe(1);
    });
    it("blocks the module when the flag is off", async () => {
      vi.stubEnv("FLASH_ANZAN_ENABLED", "false");
      await expect(start(student, recipientId)).rejects.toThrow(/unavailable/);
    });
    it("rejects stale set revisions atomically", async () => {
      const result = await Promise.allSettled([
        api.saveFlashSet(
          teacher,
          { ...config, name: "A" },
          { id: setId, revision: 1, publish: true },
        ),
        api.saveFlashSet(
          teacher,
          { ...config, name: "B" },
          { id: setId, revision: 1, publish: true },
        ),
      ]);
      expect(result.filter((r) => r.status === "fulfilled")).toHaveLength(1);
      expect(await db().flashAnzanQuestion.count({ where: { setId } })).toBe(2);
    });
    it("rejects early answers and never leaks END-mode answer keys before completion", async () => {
      const id = await start(student, recipientId);
      const state = await api.studentFlashState(student, id);
      expect(state.question?.terms).toEqual([4, -2, 7, -1]);
      expect(JSON.stringify(state)).not.toContain('"correctAnswer"');
      await expect(
        api.studentFlashState(student, id, { position: 0, answer: 8 }),
      ).rejects.toThrow(/Wait/);
    });
    it("locks answers idempotently and reveals EACH keys only after lock", async () => {
      await api.saveFlashSet(
        teacher,
        { ...config, answerMode: "EACH" },
        { id: setId, revision: 1, publish: true },
      );
      const aid = await api.assignFlashSet(teacher, {
        setId,
        levelId,
        groupId,
        studentId: student.id,
        opensAt: new Date(Date.now() - 1000).toISOString(),
        attemptLimit: 2,
      });
      const r = await db().flashAnzanAssignmentRecipient.findFirstOrThrow({
          where: { assignmentId: aid },
        }),
        id = await start(student, r.id),
        a = await db().flashAnzanAttempt.findUniqueOrThrow({ where: { id } });
      expect(
        (await api.studentFlashState(student, id)).answers[0].correctAnswer,
      ).toBeUndefined();
      vi.setSystemTime(a.startedAt.getTime() + 9500);
      await api.studentFlashState(student, id, { position: 0, answer: 8 });
      const state = await api.studentFlashState(student, id, {
        position: 0,
        answer: 999,
      });
      expect(state.answers[0]).toMatchObject({
        studentAnswer: 8,
        correctAnswer: 8,
        isCorrect: true,
      });
      expect(state.answers[1].correctAnswer).toBeUndefined();
    });
    it("scores correct, wrong, blank and negative answers on the server", async () => {
      const id = await start(student, recipientId);
      const result = await answerAll(id, [8, null]);
      expect(result).toMatchObject({
        status: "COMPLETED",
        accuracy: 50,
        correctCount: 1,
        qualified: false,
      });
      expect(result.answers[1].studentAnswer).toBeNull();
    });
    it("accepts a negative correct answer", async () => {
      const s = await api.saveFlashSet(
        teacher,
        { ...config, questions: [{ terms: [-4, 2] }] },
        { publish: true },
      );
      const a = await api.assignFlashSet(teacher, {
        setId: s.id,
        levelId,
        groupId,
        studentId: student.id,
        opensAt: new Date(Date.now() - 1000).toISOString(),
        attemptLimit: 1,
      });
      const r = await db().flashAnzanAssignmentRecipient.findFirstOrThrow({
          where: { assignmentId: a },
        }),
        id = await start(student, r.id),
        attempt = await db().flashAnzanAttempt.findUniqueOrThrow({
          where: { id },
        });
      vi.setSystemTime(attempt.startedAt.getTime() + 6300);
      await api.studentFlashState(student, id, { position: 0, answer: -2 });
      vi.setSystemTime(attempt.expiresAt.getTime() + 1);
      expect((await api.studentFlashState(student, id)).accuracy).toBe(100);
    });
    it("expired unanswered windows stay blank and cannot be reopened", async () => {
      const id = await start(student, recipientId),
        a = await db().flashAnzanAttempt.findUniqueOrThrow({ where: { id } });
      vi.setSystemTime(a.startedAt.getTime() + 20000);
      const state = await api.studentFlashState(student, id, {
        position: 0,
        answer: 8,
      });
      expect(state.answers[0].studentAnswer).toBeNull();
      vi.setSystemTime(a.expiresAt.getTime() + 1000);
      expect((await api.studentFlashState(student, id)).accuracy).toBe(0);
    });
    it("interruptions cannot qualify and a retry uses the next attempt", async () => {
      const id = await start(student, recipientId);
      expect(
        (await api.studentFlashState(student, id, "interrupt")).status,
      ).toBe("INTERRUPTED");
      const next = await start(student, recipientId);
      expect(next).not.toBe(id);
      expect(
        await db().flashAnzanPromotion.count({
          where: { studentId: student.id },
        }),
      ).toBe(0);
    });
    it("finalizes a disconnected partially played attempt as interrupted even when expiry reads race", async () => {
      await db().flashAnzanLevel.update({
        where: { id: levelId }, data: { minAccuracy: 50, requiredPasses: 1 },
      });
      const id = await start(student, recipientId);
      const attempt = await db().flashAnzanAttempt.findUniqueOrThrow({ where: { id } });
      const [first, second] = flashWindows(config);
      await playRound(id, attempt.startedAt, first, 8);
      vi.setSystemTime(attempt.startedAt.getTime() + second.start);
      // The server sends this response, but the disconnected Player never receives it.
      const dropped = await api.studentFlashSequence(student, id, 1);
      expect(dropped).toMatchObject({ status: "ready" });
      vi.setSystemTime(attempt.expiresAt.getTime() + 1);
      const results = await Promise.all([
        api.studentFlashState(student, id),
        api.studentFlashState(student, id),
      ]);
      for (const result of results) {
        expect(result).toMatchObject({ status: "INTERRUPTED", accuracy: 50, qualified: false });
        expect(result.answers[1].studentAnswer).toBeNull();
      }
      expect(await db().flashAnzanPromotion.count({ where: { studentId: student.id } })).toBe(0);
      expect((await db().flashAnzanProgress.findUniqueOrThrow({ where: { studentId: student.id } })).levelId).toBe(levelId);
      const next = await api.startFlashAttempt(student, recipientId);
      expect(await db().flashAnzanAttempt.findUniqueOrThrow({ where: { id: next.id } })).toMatchObject({ attemptNumber: 2 });
    });
    it("counts a played but unanswered round and records each acknowledgement only once", async () => {
      await db().flashAnzanLevel.update({
        where: { id: levelId }, data: { minAccuracy: 50, requiredPasses: 1 },
      });
      const id = await start(student, recipientId);
      const attempt = await db().flashAnzanAttempt.findUniqueOrThrow({ where: { id } });
      const [first, second] = flashWindows(config);
      await playRound(id, attempt.startedAt, first, 8);
      const epoch = attempt.startedAt.getTime();
      vi.setSystemTime(epoch + second.start);
      const { question } = await api.studentFlashState(student, id);
      expect(question?.position).toBe(1);
      const receipt = { position: 1, token: question!.playbackToken! };
      vi.setSystemTime(epoch + second.answerStart - 1);
      expect(await api.studentFlashState(student, id, undefined, receipt)).toMatchObject({ playbackRetryAfterMs: 1 });
      await expect(api.studentFlashState(student, id, undefined, { ...receipt, position: 0 })).rejects.toThrow(/invalid/);
      await expect(api.studentFlashState(otherStudent, id, undefined, receipt)).rejects.toThrow(/not found/);
      vi.setSystemTime(epoch + second.answerStart);
      await Promise.all([
        api.studentFlashState(student, id, undefined, receipt),
        api.studentFlashState(student, id, undefined, receipt),
      ]);
      expect(await db().flashAnzanEvent.count({
        where: { targetId: id, kind: "ROUND_PLAYBACK_ACKNOWLEDGED" },
      })).toBe(2);
      vi.setSystemTime(attempt.expiresAt.getTime() + 1);
      const saved = await api.studentFlashState(student, id);
      expect(saved).toMatchObject({ status: "COMPLETED", accuracy: 50, qualified: true });
      expect(saved.answers[1].studentAnswer).toBeNull();
      expect(await db().flashAnzanPromotion.count({ where: { studentId: student.id } })).toBe(1);
    });
    it("serializes double Start without duplicate attempts", async () => {
      const ids = await Promise.all([
        start(student, recipientId),
        start(student, recipientId),
      ]);
      expect(ids[0]).toBe(ids[1]);
      expect(
        await db().flashAnzanAttempt.count({ where: { recipientId } }),
      ).toBe(1);
    });
    it("prevents simultaneous assignments for one student from creating parallel assessments", async () => {
      const aid = await api.assignFlashSet(teacher, {
          setId,
          levelId,
          groupId,
          studentId: student.id,
          opensAt: new Date(Date.now() - 1000).toISOString(),
          attemptLimit: 1,
        }),
        r = await db().flashAnzanAssignmentRecipient.findFirstOrThrow({
          where: { assignmentId: aid },
        });
      const results = await Promise.allSettled([
        start(student, recipientId),
        start(student, r.id),
      ]);
      expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    });
    it("two consecutive passes promote only Flash level, once, under concurrent finalization", async () => {
      const before = await db().user.findUniqueOrThrow({
        where: { id: student.id },
        select: { currentLevelId: true, academicLevelId: true },
      });
      await answerAll(await start(student, recipientId));
      const id = await start(student, recipientId),
        a = await db().flashAnzanAttempt.findUniqueOrThrow({ where: { id } });
      for (const w of flashWindows(config)) {
        await playRound(id, a.startedAt, w, [8, 7][w.position]);
      }
      vi.setSystemTime(a.expiresAt.getTime() + 1);
      const results = await Promise.all([
        api.studentFlashState(student, id),
        api.studentFlashState(student, id),
      ]);
      expect(results.every((r) => r.accuracy === 100)).toBe(true);
      expect(
        (
          await db().flashAnzanProgress.findUniqueOrThrow({
            where: { studentId: student.id },
          })
        ).levelId,
      ).toBe(nextId);
      expect(
        await db().flashAnzanPromotion.count({
          where: { studentId: student.id },
        }),
      ).toBe(1);
      expect(
        await db().user.findUniqueOrThrow({
          where: { id: student.id },
          select: { currentLevelId: true, academicLevelId: true },
        }),
      ).toEqual(before);
    });
    it("a failed attempt breaks a consecutive streak", async () => {
      await answerAll(await start(student, recipientId));
      await answerAll(await start(student, recipientId), [0, 0]);
      await answerAll(await start(student, recipientId));
      expect(
        (
          await db().flashAnzanProgress.findUniqueOrThrow({
            where: { studentId: student.id },
          })
        ).levelId,
      ).toBe(levelId);
    });
    it("requires server-side teacher approval when configured, with duplicate protection", async () => {
      await db().flashAnzanLevel.update({
        where: { id: levelId },
        data: { requiredPasses: 1, requiresApproval: true },
      });
      await answerAll(await start(student, recipientId));
      const p = await db().flashAnzanPromotion.findFirstOrThrow({
        where: { studentId: student.id },
      });
      expect(p.status).toBe("PENDING");
      await expect(api.approveFlashPromotion(outsider, p.id)).rejects.toThrow();
      await expect(api.approveFlashPromotion(student, p.id)).rejects.toThrow();
      await Promise.all([
        api.approveFlashPromotion(peer, p.id),
        api.approveFlashPromotion(peer, p.id),
      ]);
      expect(
        (
          await db().flashAnzanProgress.findUniqueOrThrow({
            where: { studentId: student.id },
          })
        ).levelId,
      ).toBe(nextId);
    });
    it("rejects foreign students, canceled assignments, future windows and attempt exhaustion", async () => {
      await expect(start(otherStudent, recipientId)).rejects.toThrow(
        /not found/,
      );
      for (let n = 0; n < 5; n++) {
        const id = await start(student, recipientId);
        await api.studentFlashState(student, id, "interrupt");
      }
      await expect(start(student, recipientId)).rejects.toThrow(/all attempts/);
      await api.setFlashAssignmentStatus(peer, assignmentId, "CANCELED");
      await expect(start(student, recipientId)).rejects.toThrow(/unavailable/);
    });
    it("historical authorization follows original group after student moves", async () => {
      const newGroup = await db().group.create({
        data: {
          name: "New group",
          instituteId: student.instituteId,
          teacherAssignments: { create: { teacherId: outsider.id } },
        },
      });
      await db().user.update({
        where: { id: student.id },
        data: { groupId: newGroup.id },
      });
      expect(
        (await api.flashWorkspace(peer)).assignments.map((a) => a.id),
      ).toContain(assignmentId);
      expect((await api.flashWorkspace(outsider)).assignments).toHaveLength(0);
      expect(
        (await api.flashWorkspace(admin)).assignments.map((a) => a.id),
      ).toContain(assignmentId);
      expect(
        (await api.studentFlashWorkspace(student)).recipients.map((r) => r.id),
      ).toContain(recipientId);
    });
    it("teacher presentation reads do not create attempts or progress", async () => {
      await api.getFlashSet(teacher, setId, true);
      expect(
        await db().flashAnzanAttempt.count({
          where: { instituteId: student.instituteId },
        }),
      ).toBe(0);
      expect(
        await db().flashAnzanProgress.count({
          where: { instituteId: student.instituteId },
        }),
      ).toBe(0);
    });
    it("retries and concurrent assignment saves reuse one request snapshot", async () => {
      const requestId = randomUUID(),
        input = {
          requestId,
          setId,
          levelId,
          groupId,
          studentId: student.id,
          opensAt: new Date(Date.now() - 1000).toISOString(),
          attemptLimit: 2,
        };
      const ids = await Promise.all([
        api.assignFlashSet(teacher, input),
        api.assignFlashSet(teacher, input),
      ]);
      expect(ids[0]).toBe(ids[1]);
      expect(
        await db().flashAnzanAssignment.count({
          where: { createdById: teacher.id, requestId },
        }),
      ).toBe(1);
      await expect(
        api.assignFlashSet(teacher, { ...input, attemptLimit: 3 }),
      ).rejects.toThrow(/different assignment/);
    });
    it("does not reorder an already used Flash level underneath student history", async () => {
      const level = await db().flashAnzanLevel.findUniqueOrThrow({
        where: { id: levelId },
      });
      await expect(
        api.saveFlashLevel(teacher, { ...level, orderIndex: 8 }),
      ).rejects.toThrow(/order/i);
      expect(
        (
          await db().flashAnzanLevel.findUniqueOrThrow({
            where: { id: levelId },
          })
        ).orderIndex,
      ).toBe(1);
    });
    it("can extend a completed terminal Flash path without rewriting its historical promotion", async () => {
      for (const id of [levelId, nextId]) {
        const level = await db().flashAnzanLevel.findUniqueOrThrow({
          where: { id },
        });
        await api.saveFlashLevel(teacher, { ...level, requiredPasses: 1 });
      }
      await answerAll(await start(student, recipientId));
      const aid = await api.assignFlashSet(teacher, {
          setId,
          levelId: nextId,
          groupId,
          studentId: student.id,
          opensAt: new Date(Date.now() - 1000).toISOString(),
          attemptLimit: 1,
        }),
        r = await db().flashAnzanAssignmentRecipient.findFirstOrThrow({
          where: { assignmentId: aid },
        });
      await answerAll(await start(student, r.id));
      const history = await db().flashAnzanPromotion.findUniqueOrThrow({
        where: {
          studentId_fromLevelId: { studentId: student.id, fromLevelId: nextId },
        },
      });
      expect(history.toLevelId).toBeNull();
      const next = await api.saveFlashLevel(teacher, {
        name: "Flash 3",
        orderIndex: 3,
        isActive: true,
        minAccuracy: 90,
        requiredPasses: 2,
        consecutive: true,
        minQuestions: 2,
        maxIntervalMs: 1600,
        requiresApproval: false,
      });
      const newer = await api.assignFlashSet(teacher, {
          setId,
          levelId: next,
          groupId,
          studentId: student.id,
          opensAt: new Date(Date.now() - 1000).toISOString(),
          attemptLimit: 1,
        }),
        target = await db().flashAnzanAssignmentRecipient.findFirstOrThrow({
          where: { assignmentId: newer },
        });
      await expect(start(student, target.id)).resolves.toBeTruthy();
      expect(
        (
          await db().flashAnzanProgress.findUniqueOrThrow({
            where: { studentId: student.id },
          })
        ).levelId,
      ).toBe(next);
      expect(
        await db().flashAnzanPromotion.findUniqueOrThrow({
          where: { id: history.id },
        }),
      ).toEqual(history);
      expect(
        await db().flashAnzanEvent.count({
          where: { instituteId: student.instituteId, kind: "PATH_EXTENDED" },
        }),
      ).toBe(1);
    });
    it("a simultaneous set edit cannot mix question content and timing revisions", async () => {
      const input = {
        setId,
        levelId,
        groupId,
        studentId: student.id,
        opensAt: new Date(Date.now() - 1000).toISOString(),
        attemptLimit: 1,
      };
      const [id] = await Promise.all([
        api.assignFlashSet(teacher, input),
        api.saveFlashSet(
          teacher,
          { ...config, numberIntervalMs: 500, questions: [{ terms: [99, 1] }] },
          { id: setId, revision: 1, publish: true },
        ),
      ]);
      const a = await db().flashAnzanAssignment.findUniqueOrThrow({
          where: { id },
        }),
        s = a.snapshot as unknown as FlashSetInput;
      expect([
        s.numberIntervalMs,
        s.questions[0].terms[0],
        s.questions.length,
      ]).toEqual(s.numberIntervalMs === 1600 ? [1600, 4, 2] : [500, 99, 1]);
    });
    it("finalization after the due time preserves answers locked within their windows", async () => {
      const dueAt = new Date(Date.now() + 60000),
        aid = await api.assignFlashSet(teacher, {
          setId,
          levelId,
          groupId,
          studentId: student.id,
          opensAt: new Date(Date.now() - 1000).toISOString(),
          dueAt: dueAt.toISOString(),
          attemptLimit: 1,
        });
      const r = await db().flashAnzanAssignmentRecipient.findFirstOrThrow({
          where: { assignmentId: aid },
        }),
        id = await start(student, r.id),
        a = await db().flashAnzanAttempt.findUniqueOrThrow({ where: { id } });
      for (const w of flashWindows(config)) {
        vi.setSystemTime(a.startedAt.getTime() + w.answerStart + 100);
        await api.studentFlashState(student, id, {
          position: w.position,
          answer: [8, 7][w.position],
        });
      }
      vi.setSystemTime(dueAt.getTime() + 1000);
      expect((await api.studentFlashState(student, id)).accuracy).toBe(100);
    });
    it("a canceled expired attempt cannot promote a student during start recovery", async () => {
      await answerAll(await start(student, recipientId));
      const id = await start(student, recipientId),
        a = await db().flashAnzanAttempt.findUniqueOrThrow({ where: { id } });
      for (const w of flashWindows(config)) {
        vi.setSystemTime(a.startedAt.getTime() + w.answerStart + 100);
        await api.studentFlashState(student, id, {
          position: w.position,
          answer: [8, 7][w.position],
        });
      }
      await api.setFlashAssignmentStatus(peer, assignmentId, "CANCELED");
      vi.setSystemTime(a.expiresAt.getTime() + 1);
      const aid = await api.assignFlashSet(teacher, {
          setId,
          levelId,
          groupId,
          studentId: student.id,
          opensAt: new Date(Date.now() - 1000).toISOString(),
          attemptLimit: 1,
        }),
        r = await db().flashAnzanAssignmentRecipient.findFirstOrThrow({
          where: { assignmentId: aid },
        });
      await start(student, r.id);
      expect(
        (await db().flashAnzanAttempt.findUniqueOrThrow({ where: { id } }))
          .qualified,
      ).toBe(false);
      expect(
        await db().flashAnzanPromotion.count({
          where: { studentId: student.id },
        }),
      ).toBe(0);
    });
    it("earned promotion remains committed when a subsequent old-level start is rejected", async () => {
      await answerAll(await start(student, recipientId));
      const id = await start(student, recipientId),
        a = await db().flashAnzanAttempt.findUniqueOrThrow({ where: { id } });
      for (const w of flashWindows(config)) {
        await playRound(id, a.startedAt, w, [8, 7][w.position]);
      }
      vi.setSystemTime(a.expiresAt.getTime() + 1);
      await expect(start(student, recipientId)).rejects.toThrow(
        /current Flash level/,
      );
      expect(
        (
          await db().flashAnzanProgress.findUniqueOrThrow({
            where: { studentId: student.id },
          })
        ).levelId,
      ).toBe(nextId);
    });
    it("retains answer snapshots after an in-flight set edit", async () => {
      const id = await start(student, recipientId);
      await api.saveFlashSet(
        teacher,
        { ...config, questions: [{ terms: [100, 200] }] },
        { id: setId, revision: 1, publish: true },
      );
      expect((await answerAll(id)).answers.map((a) => a.correctAnswer)).toEqual(
        [8, 7],
      );
    });
    it("scopes sound policy to admins, persists personal volume and rejects forged settings", async () => {
      const policy = structuredClone(defaultSoundPolicy);
      policy.events.number.allowed = false;
      policy.overrides.volume = false;
      await expect(api.saveFlashSoundPolicy(teacher, policy)).rejects.toThrow(/admin/i);
      await expect(api.saveFlashSoundPolicy(student, policy)).rejects.toThrow();
      await expect(api.saveFlashSoundPolicy(admin, { ...policy, enabled: "yes" })).rejects.toThrow();
      await api.saveFlashSoundPolicy(admin, policy);
      expect(await api.flashSoundPolicy(teacher)).toEqual(policy);
      expect(await api.flashSoundPolicy(foreign)).toEqual(defaultSoundPolicy);
      await expect(api.saveFlashSet(teacher, { ...config, soundSettings: soundPreset(defaultSoundPolicy) })).rejects.toThrow(/permissions/);
      await expect(api.saveFlashPreference(teacher, { muted: true, volume: 10 })).rejects.toThrow();
      await expect(api.saveFlashPreference(student, { muted: false, volume: 150 })).rejects.toThrow();
      await expect(api.saveFlashPreference(student, { muted: true, volume: 40, id: otherStudent.id })).rejects.toThrow();
      await api.saveFlashPreference(student, { muted: true, volume: 40 });
      const started = await api.startFlashAttempt(student, recipientId);
      expect(started.initial?.personalSound).toEqual({ muted: true, volume: 40 });
      expect(started.initial?.soundMix?.number.enabled).toBe(false);
      expect((await db().user.findUniqueOrThrow({ where: { id: otherStudent.id } })).flashSoundPreference).toBeNull();
    });
    it("snapshots session choices and keeps previous assignments independent of later set edits", async () => {
      const settings = soundPreset(defaultSoundPolicy, "Exam");
      await api.saveFlashSet(teacher, { ...config, soundSettings: settings }, { id: setId, revision: 1, publish: true });
      expect((await api.getFlashSet(teacher, setId)).soundSettings).toEqual(settings);
      const assignment = await api.assignFlashSet(teacher, {
        setId, levelId, groupId, opensAt: new Date(Date.now() - 60000).toISOString(), attemptLimit: 2,
      });
      const recipient = await db().flashAnzanAssignmentRecipient.findFirstOrThrow({ where: { assignmentId: assignment, studentId: otherStudent.id } });
      const old = await api.startFlashAttempt(student, recipientId);
      const exam = await api.startFlashAttempt(otherStudent, recipient.id);
      expect(old.initial?.soundMix?.number.enabled).toBe(true);
      expect(exam.initial?.soundMix?.number.enabled).toBe(false);
      expect(exam.initial?.soundMix?.ready.enabled).toBe(true);
    });
    it("delivers only the opening sequence on fresh Start and never grants a replay permit", async () => {
      const first = await api.startFlashAttempt(student, recipientId),
        second = await api.startFlashAttempt(student, recipientId);
      if (!first.fresh) throw new Error("Expected a fresh attempt");
      const persisted = await db().flashAnzanAttempt.findUniqueOrThrow({ where: { id: first.id } });
      expect(first.initial).toMatchObject({
        id: first.id,
        startedAt: persisted.startedAt.getTime(),
        question: { position: 0, terms: config.questions[0].terms, locked: false, playbackToken: expect.any(String) },
        answers: config.questions.map((_, position) => ({ position, studentAnswer: null })),
      });
      expect(JSON.stringify(first.initial).match(/"terms":/g)).toHaveLength(1);
      expect(JSON.stringify(first.initial)).not.toContain("correctAnswer");
      expect(persisted.expiresAt.getTime() - persisted.startedAt.getTime()).toBe(first.initial.windows.at(-1)?.end);
      expect(second).toEqual({ id: first.id, fresh: false });
    });
    it.each([["END", 0], ["EACH", 500]] as const)("enforces the graded release boundary in both paths for %s with configured gap %i", async (answerMode, questionGapMs) => {
      const set: FlashSetInput = {
        ...config, answerMode, questionGapMs,
        questions: [{ terms: [9, -4] }, { terms: [-8, 1], questionGapMs: 1700 }, { terms: [6, -6] }],
      };
      const created = await api.saveFlashSet(teacher, set, { id: setId, revision: 1, publish: true });
      const assignment = await api.assignFlashSet(teacher, {
        setId: created.id, levelId, groupId, studentId: student.id,
        opensAt: new Date(Date.now() - 60000).toISOString(), attemptLimit: 2,
      });
      const recipient = await db().flashAnzanAssignmentRecipient.findFirstOrThrow({ where: { assignmentId: assignment } });
      const windows = flashWindows(set, FLASH_MIN_DELIVERY_GAP_MS);
      const durationMs = windows.at(-1)!.end;
      expect((await api.studentFlashWorkspace(student)).recipients.find((entry) => entry.id === recipient.id)).toMatchObject({
        assignment: { durationMs, deliveryGap: { min: 1000, max: 1700 } },
      });
      const id = await start(student, recipient.id);
      const attempt = await db().flashAnzanAttempt.findUniqueOrThrow({ where: { id } });
      const ms = attempt.startedAt.getTime();
      const [first, second, third] = windows;
      expect(attempt.ruleSnapshot).toMatchObject({ minimumDeliveryGapMs: 1000 });
      expect(attempt.expiresAt.getTime() - ms).toBe(durationMs);
      expect(second.start - first.answerEnd).toBe(1000);
      expect(third.start - second.answerEnd).toBe(1700);
      vi.setSystemTime(ms + first.answerEnd - 1);
      expect(await api.studentFlashSequence(student, id, 1)).toEqual({ status: "early", retryAfterMs: 1 });
      expect(await api.studentFlashSequence(student, id, 2)).toEqual({ status: "unavailable" });
      expect(await api.studentFlashSequence(otherStudent, id, 1)).toEqual({ status: "unavailable" });
      await expect(api.studentFlashSequence(foreign, id, 1)).rejects.toThrow();
      let state = await api.studentFlashState(student, id);
      expect(state.question).toMatchObject({ position: 0, terms: [9, -4] });
      expect(state.windows).toEqual(windows);
      expect(state.answers.every(answer => answer.correctAnswer === undefined)).toBe(true);
      expect((await db().flashAnzanAnswer.findFirstOrThrow({ where: { attemptId: id, position: 0 } })).lockedAt).toBeNull();
      vi.setSystemTime(ms + first.answerEnd);
      expect(await api.studentFlashSequence(student, id, 1)).toEqual({
        status: "ready", sequence: { position: 1, terms: [-8, 1], playbackToken: expect.stringMatching(/^[0-9a-f]{64}$/) },
      });
      state = await api.studentFlashState(student, id, { position: 0, answer: 5 });
      expect(state.question).toMatchObject({ position: 1, terms: [-8, 1] });
      expect(state.answers[0].studentAnswer).toBeNull();
      expect(state.answers[0].correctAnswer).toBe(answerMode === "EACH" ? 5 : undefined);
      expect(state.answers[1].correctAnswer).toBeUndefined();
      vi.setSystemTime(ms + second.answerStart);
      expect(await api.studentFlashSequence(student, id, 1)).toEqual({ status: "unavailable" });
      vi.setSystemTime(ms + second.answerEnd);
      expect(await api.studentFlashSequence(student, id, 2)).toEqual({ status: "early", retryAfterMs: 700 });
      expect((await api.studentFlashState(student, id)).question).toBeNull();
      vi.setSystemTime(ms + third.start - 1000);
      expect(await api.studentFlashSequence(student, id, 2)).toMatchObject({ status: "ready", sequence: { position: 2, terms: [6, -6] } });
      await api.studentFlashState(student, id, "interrupt");
      expect(await api.studentFlashSequence(student, id, 2)).toEqual({ status: "unavailable" });
    });
    it("preserves legacy in-progress and terminal attempt timing while using the new release boundary", async () => {
      const set = { ...config, questionGapMs: 0 };
      const created = await api.saveFlashSet(teacher, set, { id: setId, revision: 1, publish: true });
      const assignment = await api.assignFlashSet(teacher, {
        setId: created.id, levelId, groupId, studentId: student.id,
        opensAt: new Date(Date.now() - 60000).toISOString(), attemptLimit: 2,
      });
      const recipient = await db().flashAnzanAssignmentRecipient.findFirstOrThrow({ where: { assignmentId: assignment } });
      const id = await start(student, recipient.id);
      const attempt = await db().flashAnzanAttempt.findUniqueOrThrow({ where: { id } });
      const legacyWindows = flashWindows(set);
      const expiresAt = new Date(attempt.startedAt.getTime() + legacyWindows.at(-1)!.end);
      const rule = { ...(attempt.ruleSnapshot as Record<string, string | number | boolean>) };
      delete rule.minimumDeliveryGapMs;
      await db().flashAnzanAttempt.update({ where: { id }, data: { ruleSnapshot: rule, expiresAt } });

      vi.setSystemTime(attempt.startedAt.getTime() + legacyWindows[0].answerEnd - 1);
      expect(await api.startFlashAttempt(student, recipient.id)).toEqual({ id, fresh: false });
      expect(await api.studentFlashSequence(student, id, 1)).toEqual({ status: "early", retryAfterMs: 1 });
      expect((await api.studentFlashState(student, id)).windows).toEqual(legacyWindows);
      vi.setSystemTime(attempt.startedAt.getTime() + legacyWindows[0].answerEnd);
      expect(await api.studentFlashSequence(student, id, 1)).toMatchObject({ status: "ready" });
      vi.setSystemTime(expiresAt.getTime());
      expect(await api.studentFlashState(student, id)).toMatchObject({ status: "INTERRUPTED", windows: legacyWindows });
      expect(await db().flashAnzanAttempt.findUniqueOrThrow({ where: { id } })).toMatchObject({ ruleSnapshot: rule, expiresAt });
    });
    it("projects initial eligibility without creating progress, then rejects a newly inactive level on Start", async () => {
      const assignment = () => api.studentFlashWorkspace(student).then(
        (workspace) => workspace.recipients.find((entry) => entry.id === recipientId),
      );
      expect(await assignment()).toMatchObject({ status: "ready", remainingAttempts: 5 });
      expect(await db().flashAnzanProgress.findUnique({ where: { studentId: student.id } })).toBeNull();
      await db().flashAnzanLevel.update({ where: { id: levelId }, data: { isActive: false } });
      await expect(start(student, recipientId)).rejects.toThrow(/current Flash level/);
      expect(await assignment()).toMatchObject({ status: "inactive-level" });
      expect(await db().flashAnzanAttempt.count({ where: { recipientId } })).toBe(0);
    });
    it("shows an existing attempt to check and blocks competing exercises", async () => {
      const another = await api.assignFlashSet(teacher, {
        setId, levelId, groupId, studentId: student.id,
        opensAt: new Date(Date.now() - 60000).toISOString(), attemptLimit: 2,
      });
      const existing = await start(student, recipientId);
      const workspace = await api.studentFlashWorkspace(student);
      expect(workspace.attemptToCheck?.id).toBe(existing);
      expect(workspace.recipients.find((r) => r.id === recipientId)).toMatchObject({
        status: "check-attempt", remainingAttempts: 4,
      });
      const competing = workspace.recipients.find((r) => r.assignment.id === another)!;
      expect(competing.status).toBe("other-attempt");
      await expect(start(student, competing.id)).rejects.toThrow(/Finish your current/);
    });
    it("uses the persisted requirement for completed student review after level edits", async () => {
      const id = await start(student, recipientId);
      const active = await api.studentFlashState(student, id);
      expect(active.resultDetails).toBeUndefined();
      expect((await answerAll(id)).resultDetails?.minAccuracy).toBe(80);
      await db().flashAnzanLevel.update({ where: { id: levelId }, data: { minAccuracy: 99 } });
      expect(await api.studentFlashState(student, id)).toMatchObject({
        qualified: true, accuracy: 100, resultDetails: { minAccuracy: 80 },
      });
    });
    it("rejects future and too-short availability windows", async () => {
      for (const window of [
        { opensAt: new Date(Date.now() + 60000).toISOString() },
        {
          opensAt: new Date(Date.now() - 1000).toISOString(),
          dueAt: new Date(Date.now() + 1000).toISOString(),
        },
      ]) {
        const id = await api.assignFlashSet(teacher, {
          setId,
          levelId,
          groupId,
          studentId: student.id,
          attemptLimit: 1,
          ...window,
        });
        const r = await db().flashAnzanAssignmentRecipient.findFirstOrThrow({
          where: { assignmentId: id },
        });
        const workspace = await api.studentFlashWorkspace(student);
        expect(workspace.recipients.find((entry) => entry.id === r.id)?.status).toBe(
          "dueAt" in window ? "too-late" : "upcoming",
        );
        await expect(start(student, r.id)).rejects.toThrow();
      }
    });
    it("finalizes abandoned expired attempts before another start", async () => {
      const id = await start(student, recipientId),
        attempt = await db().flashAnzanAttempt.findUniqueOrThrow({
          where: { id },
        });
      vi.setSystemTime(attempt.expiresAt.getTime() + 10);
      const next = await start(student, recipientId);
      expect(next).not.toBe(id);
      expect(
        (await db().flashAnzanAttempt.findUniqueOrThrow({ where: { id } }))
          .status,
      ).toBe("INTERRUPTED");
    });
    it("rejects starting at a future level without previous level completion", async () => {
      const a = await api.assignFlashSet(teacher, {
        setId,
        levelId: nextId,
        groupId,
        studentId: student.id,
        opensAt: new Date(Date.now() - 1000).toISOString(),
        attemptLimit: 1,
      });
      const r = await db().flashAnzanAssignmentRecipient.findFirstOrThrow({
        where: { assignmentId: a },
      });
      await expect(start(student, r.id)).rejects.toThrow(/current Flash level/);
    });
    it("preserves completed results when archived and stops unfinished canceled attempts", async () => {
      const id = await start(student, recipientId);
      await answerAll(id);
      await api.setFlashAssignmentStatus(peer, assignmentId, "ARCHIVED");
      expect((await api.studentFlashState(student, id)).accuracy).toBe(100);
      const a = await api.assignFlashSet(teacher, {
        setId,
        levelId,
        groupId,
        studentId: student.id,
        opensAt: new Date(Date.now() - 1000).toISOString(),
        attemptLimit: 1,
      });
      const r = await db().flashAnzanAssignmentRecipient.findFirstOrThrow({
          where: { assignmentId: a },
        }),
        running = await start(student, r.id);
      await api.setFlashAssignmentStatus(peer, a, "CANCELED");
      expect((await api.studentFlashState(student, running)).status).toBe(
        "INTERRUPTED",
      );
    });
    it("database prevents assignment scope changes and locked-answer edits", async () => {
      await expect(
        db().flashAnzanAssignment.update({
          where: { id: assignmentId },
          data: { snapshot: { name: "tampered" } },
        }),
      ).rejects.toThrow();
      const id = await start(student, recipientId);
      await answerAll(id);
      const answer = await db().flashAnzanAnswer.findFirstOrThrow({
        where: { attemptId: id },
      });
      await expect(
        db().flashAnzanAnswer.update({
          where: { id: answer.id },
          data: { studentAnswer: 123 },
        }),
      ).rejects.toThrow();
    });
    it("enforces tenant foreign keys and append-only audit records", async () => {
      await expect(
        db().flashAnzanAssignmentRecipient.create({
          data: {
            instituteId: foreign.instituteId,
            assignmentId,
            studentId: student.id,
          },
        }),
      ).rejects.toThrow();
      const row = await db().flashAnzanEvent.findFirstOrThrow({
        where: { instituteId: teacher.instituteId },
      });
      await expect(
        db().flashAnzanEvent.update({
          where: { id: row.id },
          data: { kind: "TAMPER" },
        }),
      ).rejects.toThrow();
      await expect(
        db().flashAnzanEvent.delete({ where: { id: row.id } }),
      ).rejects.toThrow();
    });
  },
);
