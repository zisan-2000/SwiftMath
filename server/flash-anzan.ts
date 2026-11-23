import "server-only";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/lib/generated/prisma/client";
import {
  PERMISSIONS,
  FLASH_STAFF_PERMISSIONS,
  type Permission,
} from "@/lib/permissions";
import { can } from "@/server/permissions";
import { teacherGroupScope, lockTeacherGroup } from "@/server/group-access";
import { flashAnzanEnabled } from "@/server/flash-anzan-flag";
import {
  FlashError,
  calculateFlashAnswer,
  flashWindows,
  integer,
  meetsFlashProgression,
  qualifiesFlash,
  validateFlashRule,
  validateFlashSet,
  type FlashRule,
  type FlashSnapshot,
} from "@/lib/flash-anzan";

type Actor = { id: string; instituteId: string };
type Tx = Prisma.TransactionClient;
export async function flashActor(
  actor: Actor,
  permission: Permission | readonly Permission[],
) {
  if (!flashAnzanEnabled())
    throw new FlashError("Flash Anzan is currently unavailable.");
  const user = await prisma.user.findFirst({
    where: {
      id: actor.id,
      instituteId: actor.instituteId,
      isActive: true,
      institute: { isActive: true },
    },
    select: { id: true, instituteId: true, role: true },
  });
  const permissions =
    typeof permission === "string" ? [permission] : permission;
  const studentPermission = permissions.every(
    (p) => p === PERMISSIONS.FLASH_START || p === PERMISSIONS.FLASH_SUBMIT,
  );
  if (
    !user ||
    (studentPermission
      ? user.role !== "STUDENT"
      : !["TEACHER", "ADMIN"].includes(user.role)) ||
    !(await Promise.all(permissions.map((p) => can(user, p)))).some(Boolean)
  )
    throw new FlashError(
      "You do not have permission for this Flash Anzan activity.",
    );
  return user;
}
function setScope(actor: Actor & { role: string }) {
  return {
    instituteId: actor.instituteId,
    ...(actor.role === "TEACHER" ? { createdById: actor.id } : {}),
  };
}
function assignmentScope(
  actor: Actor & { role: string },
): Prisma.FlashAnzanAssignmentWhereInput {
  return {
    instituteId: actor.instituteId,
    ...(actor.role === "TEACHER"
      ? { originGroup: teacherGroupScope(actor) }
      : {}),
  };
}
function snapshot(value: Prisma.JsonValue): FlashSnapshot {
  const v = value as unknown as FlashSnapshot;
  return { ...validateFlashSet(v), revision: v.revision };
}
async function event(
  tx: Tx,
  actor: Actor,
  kind: string,
  targetId: string,
  details: Prisma.InputJsonValue = {},
) {
  await tx.flashAnzanEvent.create({
    data: {
      instituteId: actor.instituteId,
      actorId: actor.id,
      kind,
      targetId,
      details,
    },
  });
}
async function lockStudent(tx: Tx, studentId: string) {
  await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(hashtext('swiftmath-flash-anzan'), hashtext(${studentId}))`;
}
/** Curriculum edits are exclusive; independent student progression shares the
 * lock. This avoids changing the path between eligibility and commit. */
async function lockFlashLevels(tx: Tx, instituteId: string, exclusive = false) {
  if (exclusive)
    await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(hashtext('swiftmath-flash-levels'), hashtext(${instituteId}))`;
  else
    await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock_shared(hashtext('swiftmath-flash-levels'), hashtext(${instituteId}))`;
}

export async function saveFlashSet(
  actor: Actor,
  input: unknown,
  options: { id?: string; revision?: number; publish?: boolean } = {},
) {
  const user = await flashActor(actor, PERMISSIONS.FLASH_MANAGE);
  const data = validateFlashSet(input);
  const { questions, ...fields } = data;
  if (options.id) integer(options.revision, 1, 2147483646, "Revision");
  return prisma.$transaction(async (tx) => {
    if (options.id) {
      const updated = await tx.flashAnzanSet.updateMany({
        where: {
          id: options.id,
          ...setScope(user),
          revision: options.revision,
          status: { not: "ARCHIVED" },
        },
        data: {
          ...fields,
          status: options.publish ? "PUBLISHED" : "DRAFT",
          revision: { increment: 1 },
        },
      });
      if (updated.count !== 1)
        throw new FlashError(
          "This set changed in another window. Reload before saving; nothing was overwritten.",
        );
      await tx.flashAnzanQuestion.deleteMany({ where: { setId: options.id } });
    }
    const set = options.id
      ? await tx.flashAnzanSet.findUniqueOrThrow({ where: { id: options.id } })
      : await tx.flashAnzanSet.create({
          data: {
            ...fields,
            instituteId: user.instituteId,
            createdById: user.id,
            status: options.publish ? "PUBLISHED" : "DRAFT",
          },
        });
    await tx.flashAnzanQuestion.createMany({
      data: questions.map((q, position) => ({
        ...q,
        position,
        setId: set.id,
        instituteId: user.instituteId,
      })),
    });
    await event(
      tx,
      user,
      options.publish ? "SET_PUBLISHED" : "SET_SAVED",
      set.id,
      { revision: set.revision },
    );
    return { id: set.id, revision: set.revision };
  });
}
export async function getFlashSet(
  actor: Actor,
  id: string,
  presentation = false,
) {
  const user = await flashActor(
    actor,
    presentation ? PERMISSIONS.FLASH_PRESENT : PERMISSIONS.FLASH_MANAGE,
  );
  const set = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM flash_anzan_set WHERE id=${id} AND "instituteId"=${user.instituteId} FOR SHARE`;
    return tx.flashAnzanSet.findFirst({
      where: { id, ...setScope(user) },
      include: { questions: { orderBy: { position: "asc" } } },
    });
  });
  if (!set) throw new FlashError("Question set not found.");
  return set;
}
export type FlashAssignmentInput = {
  requestId?: string;
  setId: string;
  levelId: string;
  groupId: string;
  studentId?: string;
  opensAt: string;
  dueAt?: string;
  attemptLimit: number;
};
export async function assignFlashSet(
  actor: Actor,
  input: FlashAssignmentInput,
) {
  const user = await flashActor(actor, PERMISSIONS.FLASH_ASSIGN);
  const opensAt = new Date(input.opensAt),
    dueAt = input.dueAt ? new Date(input.dueAt) : null;
  if (
    !Number.isFinite(opensAt.getTime()) ||
    (dueAt && (!Number.isFinite(dueAt.getTime()) || dueAt <= opensAt))
  )
    throw new FlashError("Choose a valid availability window.");
  integer(input.attemptLimit, 1, 20, "Attempt limit");
  if (
    input.requestId !== undefined &&
    (typeof input.requestId !== "string" ||
      !/^[a-zA-Z0-9-]{16,80}$/.test(input.requestId))
  )
    throw new FlashError("Invalid assignment request. Reload the page.");
  return prisma.$transaction(async (tx) => {
    // Group locks also serialize against multi-teacher assignment replacement.
    if (user.role === "TEACHER")
      await lockTeacherGroup(tx, user, input.groupId);
    else
      await tx.$queryRaw`SELECT id FROM "group" WHERE id=${input.groupId} AND "instituteId"=${user.instituteId} FOR SHARE`;
    const group = await tx.group.findFirst({
      where: {
        id: input.groupId,
        instituteId: user.instituteId,
        ...(user.role === "TEACHER" ? teacherGroupScope(user) : {}),
      },
      select: { id: true },
    });
    if (!group) throw new FlashError("Group not found or not assigned to you.");
    if (input.requestId) {
      await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(hashtext('flash-assignment'), hashtext(${user.id + input.requestId}))`;
      const existing = await tx.flashAnzanAssignment.findUnique({
        where: {
          createdById_requestId: {
            createdById: user.id,
            requestId: input.requestId,
          },
        },
        include: { recipients: { select: { studentId: true } } },
      });
      if (existing) {
        if (
          existing.setId !== input.setId ||
          existing.levelId !== input.levelId ||
          existing.originGroupId !== input.groupId ||
          existing.opensAt.getTime() !== opensAt.getTime() ||
          existing.dueAt?.getTime() !== dueAt?.getTime() ||
          existing.attemptLimit !== input.attemptLimit ||
          existing.targetType !== (input.studentId ? "STUDENT" : "GROUP") ||
          (input.studentId &&
            existing.recipients[0]?.studentId !== input.studentId)
        )
          throw new FlashError(
            "This request already saved a different assignment. Reload before creating another.",
          );
        return existing.id;
      }
    }
    await tx.$queryRaw`SELECT id FROM flash_anzan_set WHERE id=${input.setId} AND "instituteId"=${user.instituteId} FOR SHARE`;
    const set = await tx.flashAnzanSet.findFirst({
      where: { id: input.setId, ...setScope(user), status: "PUBLISHED" },
      include: { questions: { orderBy: { position: "asc" } } },
    });
    await lockFlashLevels(tx, user.instituteId);
    const level = await tx.flashAnzanLevel.findFirst({
      where: {
        id: input.levelId,
        instituteId: user.instituteId,
        isActive: true,
      },
    });
    if (!set || !level)
      throw new FlashError("Choose a published set and an active Flash level.");
    const config: FlashSnapshot = {
      ...validateFlashSet(set),
      revision: set.revision,
    };
    // Placement is stable for recipient materialization, including an individual target.
    await tx.$queryRaw`SELECT id FROM "user" WHERE "instituteId"=${user.instituteId} AND "groupId"=${group.id} AND role='STUDENT' ORDER BY id FOR SHARE`;
    const students = await tx.user.findMany({
      where: {
        instituteId: user.instituteId,
        groupId: group.id,
        role: "STUDENT",
        isActive: true,
        ...(input.studentId ? { id: input.studentId } : {}),
      },
      select: { id: true },
    });
    if (!students.length)
      throw new FlashError("No eligible student in that group.");
    const assignment = await tx.flashAnzanAssignment.create({
      data: {
        instituteId: user.instituteId,
        setId: set.id,
        levelId: level.id,
        createdById: user.id,
        originGroupId: group.id,
        requestId: input.requestId,
        targetType: input.studentId ? "STUDENT" : "GROUP",
        snapshot: config as unknown as Prisma.InputJsonValue,
        opensAt,
        dueAt,
        attemptLimit: input.attemptLimit,
        recipients: {
          create: students.map((s) => ({
            studentId: s.id,
          })),
        },
      },
    });
    await event(tx, user, "ASSIGNED", assignment.id, {
      recipientCount: students.length,
      setRevision: set.revision,
      originGroupId: group.id,
    });
    return assignment.id;
  });
}
export async function setFlashAssignmentStatus(
  actor: Actor,
  id: string,
  status: string,
) {
  const user = await flashActor(actor, PERMISSIONS.FLASH_ASSIGN);
  if (!["CANCELED", "ARCHIVED"].includes(status))
    throw new FlashError("Invalid assignment status.");
  return prisma.$transaction(async (tx) => {
    const a = await tx.flashAnzanAssignment.findFirst({
      where: { id, ...assignmentScope(user) },
    });
    if (!a) throw new FlashError("Assignment not found.");
    if (user.role === "TEACHER")
      await lockTeacherGroup(tx, user, a.originGroupId);
    await tx.flashAnzanAssignment.update({ where: { id }, data: { status } });
    await event(tx, user, status, id);
  });
}
export async function saveFlashLevel(
  actor: Actor,
  input: {
    id?: string;
    name: string;
    orderIndex: number;
    isActive: boolean;
  } & FlashRule,
) {
  const user = await flashActor(actor, PERMISSIONS.FLASH_LEVEL_MANAGE);
  const rules = validateFlashRule(input);
  if (
    typeof input.name !== "string" ||
    !input.name.trim() ||
    input.name.length > 80 ||
    typeof input.isActive !== "boolean"
  )
    throw new FlashError("Enter a level name and active status.");
  integer(input.orderIndex, 1, 9999, "Level order");
  return prisma.$transaction(async (tx) => {
    await lockFlashLevels(tx, user.instituteId, true);
    const current = input.id
      ? await tx.flashAnzanLevel.findFirst({
          where: { id: input.id, instituteId: user.instituteId },
        })
      : null;
    if (input.id && !current) throw new FlashError("Flash level not found.");
    if (current && current.orderIndex !== input.orderIndex) {
      const [assignments, progress] = await Promise.all([
        tx.flashAnzanAssignment.count({ where: { levelId: current.id } }),
        tx.flashAnzanProgress.count({ where: { levelId: current.id } }),
      ]);
      if (assignments || progress)
        throw new FlashError(
          "Level order is locked after assignments or student progress exist. Keep its order and edit its rules instead.",
        );
    }
    if (
      await tx.flashAnzanLevel.count({
        where: {
          instituteId: user.instituteId,
          orderIndex: input.orderIndex,
          ...(input.id ? { id: { not: input.id } } : {}),
        },
      })
    )
      throw new FlashError("Another Flash level already uses this order.");
    const data = {
      ...rules,
      name: input.name.trim(),
      orderIndex: input.orderIndex,
      isActive: input.isActive,
    };
    const row = input.id
      ? await tx.flashAnzanLevel.update({
          where: { id: input.id, instituteId: user.instituteId },
          data,
        })
      : await tx.flashAnzanLevel.create({
          data: { ...data, instituteId: user.instituteId },
        });
    await event(tx, user, "LEVEL_CONFIGURED", row.id, data);
    return row.id;
  });
}
async function initializeProgress(tx: Tx, student: Actor) {
  const progress = await tx.flashAnzanProgress.findUnique({
    where: { studentId: student.id },
    include: { level: true },
  });
  if (progress) {
    const completed = await tx.flashAnzanPromotion.findUnique({
      where: {
        studentId_fromLevelId: {
          studentId: student.id,
          fromLevelId: progress.levelId,
        },
      },
    });
    if (completed?.status === "APPROVED" && completed.toLevelId === null) {
      const next = await tx.flashAnzanLevel.findFirst({
        where: {
          instituteId: student.instituteId,
          isActive: true,
          orderIndex: { gt: progress.level.orderIndex },
        },
        orderBy: { orderIndex: "asc" },
      });
      if (next) {
        const updated = await tx.flashAnzanProgress.update({
          where: { studentId: student.id },
          data: { levelId: next.id },
          include: { level: true },
        });
        await event(tx, student, "PATH_EXTENDED", next.id, {
          fromLevelId: progress.levelId,
          toLevelId: next.id,
        });
        return updated;
      }
    }
    return progress;
  }
  const first = await tx.flashAnzanLevel.findFirst({
    where: { instituteId: student.instituteId, isActive: true },
    orderBy: { orderIndex: "asc" },
  });
  if (!first)
    throw new FlashError(
      "Your teacher needs to configure a Flash Anzan level first.",
    );
  return tx.flashAnzanProgress.create({
    data: {
      studentId: student.id,
      instituteId: student.instituteId,
      levelId: first.id,
    },
    include: { level: true },
  });
}
export async function startFlashAttempt(actor: Actor, recipientId: string) {
  const user = await flashActor(actor, PERMISSIONS.FLASH_START);
  // A rejected new start must not roll back a previously earned result.
  await prisma.$transaction(async (tx) => {
    await lockStudent(tx, user.id);
    const expired = await tx.flashAnzanAttempt.findMany({
      where: {
        recipient: { studentId: user.id, instituteId: user.instituteId },
        status: "IN_PROGRESS",
        expiresAt: { lte: new Date() },
      },
      select: { id: true },
    });
    for (const attempt of expired)
      await finishAttempt(tx, user, attempt.id, "COMPLETED");
  });
  return prisma.$transaction(async (tx) => {
    await lockStudent(tx, user.id);
    await lockFlashLevels(tx, user.instituteId);
    const recipient = await tx.flashAnzanAssignmentRecipient.findFirst({
      where: {
        id: recipientId,
        instituteId: user.instituteId,
        studentId: user.id,
      },
      include: {
        assignment: { include: { level: true } },
        attempts: { orderBy: { attemptNumber: "desc" } },
      },
    });
    if (!recipient) throw new FlashError("Assignment not found.");
    await tx.$queryRaw`SELECT id FROM flash_anzan_assignment WHERE id=${recipient.assignmentId} FOR SHARE`;
    const a = await tx.flashAnzanAssignment.findUniqueOrThrow({
        where: { id: recipient.assignmentId },
        include: { level: true },
      }),
      now = new Date();
    if (a.status !== "ACTIVE" || a.opensAt > now || (a.dueAt && a.dueAt <= now))
      throw new FlashError(
        "This assignment is unavailable, canceled or past its due time.",
      );
    const active = recipient.attempts.find((a) => a.status === "IN_PROGRESS");
    if (active) return { id: active.id, fresh: false }; // Idempotent double Start; no replay permit.
    if (
      await tx.flashAnzanAttempt.count({
        where: { recipient: { studentId: user.id }, status: "IN_PROGRESS" },
      })
    )
      throw new FlashError("Finish your current Flash Anzan attempt first.");
    if (recipient.attempts.length >= a.attemptLimit)
      throw new FlashError("You have used all attempts for this assignment.");
    const progress = await initializeProgress(tx, user);
    if (!a.level.isActive || progress.levelId !== a.levelId)
      throw new FlashError(
        `This assignment is for ${a.level.name}. Your current Flash level is ${progress.level.name}.`,
      );
    const config = snapshot(a.snapshot);
    const endMs = flashWindows(config).at(-1)!.end;
    if (a.dueAt && now.getTime() + endMs > a.dueAt.getTime())
      throw new FlashError(
        "There is not enough time left before the due time to start this set.",
      );
    const attempt = await tx.flashAnzanAttempt.create({
      data: {
        instituteId: user.instituteId,
        recipientId,
        attemptNumber: recipient.attempts.length + 1,
        levelIdSnapshot: a.levelId,
        ruleSnapshot: validateFlashRule(
          a.level,
        ) as unknown as Prisma.InputJsonValue,
        startedAt: now,
        expiresAt: new Date(now.getTime() + endMs),
        answers: {
          create: config.questions.map((q, position) => ({
            position,
            correctAnswer: calculateFlashAnswer(q.terms),
          })),
        },
      },
    });
    await event(tx, user, "ATTEMPT_STARTED", attempt.id);
    return { id: attempt.id, fresh: true };
  });
}
async function finishAttempt(
  tx: Tx,
  user: Actor,
  id: string,
  status: "COMPLETED" | "INTERRUPTED",
) {
  const attempt = await tx.flashAnzanAttempt.findUniqueOrThrow({
    where: { id },
    include: { answers: true, recipient: { include: { assignment: true } } },
  });
  if (attempt.status !== "IN_PROGRESS") return;
  await tx.$queryRaw`SELECT id FROM flash_anzan_assignment WHERE id=${attempt.recipient.assignmentId} FOR SHARE`;
  const assignmentStatus = await tx.flashAnzanAssignment.findUniqueOrThrow({
    where: { id: attempt.recipient.assignmentId },
    select: { status: true },
  });
  if (assignmentStatus.status !== "ACTIVE") status = "INTERRUPTED";
  const config = snapshot(attempt.recipient.assignment.snapshot),
    rule = validateFlashRule(attempt.ruleSnapshot as unknown as FlashRule);
  const correctCount = attempt.answers.filter(
    (a) => a.lockedAt && a.isCorrect,
  ).length;
  const accuracy = (correctCount * 100) / config.questions.length;
  const qualified = qualifiesFlash(config, rule, accuracy, status);
  await tx.flashAnzanAnswer.updateMany({
    where: { attemptId: id, lockedAt: null },
    data: { lockedAt: new Date() },
  });
  await tx.flashAnzanAttempt.update({
    where: { id },
    data: {
      status,
      completedAt: new Date(),
      correctCount,
      accuracy,
      qualified,
    },
  });
  await event(tx, user, "ATTEMPT_FINISHED", id, {
    status,
    correctCount,
    qualified,
  });
  if (!qualified) return;
  await lockFlashLevels(tx, user.instituteId);
  const progress = await tx.flashAnzanProgress.findUnique({
    where: { studentId: user.id },
    include: { level: true },
  });
  if (!progress || progress.levelId !== attempt.levelIdSnapshot) return;
  const results = await tx.flashAnzanAttempt.findMany({
    where: {
      recipient: { studentId: user.id, instituteId: user.instituteId },
      levelIdSnapshot: progress.levelId,
      status: { not: "IN_PROGRESS" },
    },
    orderBy: [{ completedAt: "desc" }, { id: "desc" }],
    select: { qualified: true, ruleSnapshot: true },
  });
  // A rule change cannot silently count attempts under a weaker policy.
  const sameRule = (v: Prisma.JsonValue) =>
    JSON.stringify(validateFlashRule(v as unknown as FlashRule)) ===
    JSON.stringify(rule);
  if (
    !meetsFlashProgression(
      results.map((r) => r.qualified && sameRule(r.ruleSnapshot)),
      rule,
    )
  )
    return;
  if (
    await tx.flashAnzanPromotion.findUnique({
      where: {
        studentId_fromLevelId: {
          studentId: user.id,
          fromLevelId: progress.levelId,
        },
      },
    })
  )
    return;
  const next = await tx.flashAnzanLevel.findFirst({
    where: {
      instituteId: user.instituteId,
      isActive: true,
      orderIndex: { gt: progress.level.orderIndex },
    },
    orderBy: { orderIndex: "asc" },
  });
  await tx.flashAnzanPromotion.create({
    data: {
      instituteId: user.instituteId,
      studentId: user.id,
      fromLevelId: progress.levelId,
      toLevelId: next?.id,
      fromName: progress.level.name,
      toName: next?.name,
      attemptId: id,
      status: rule.requiresApproval ? "PENDING" : "APPROVED",
      approvedAt: rule.requiresApproval ? null : new Date(),
    },
  });
  if (next && !rule.requiresApproval)
    await tx.flashAnzanProgress.update({
      where: { studentId: user.id },
      data: { levelId: next.id },
    });
  await event(
    tx,
    user,
    rule.requiresApproval ? "PROMOTION_PENDING" : "LEVEL_COMPLETED",
    id,
    { fromLevelId: progress.levelId, toLevelId: next?.id ?? null },
  );
}
export async function approveFlashPromotion(actor: Actor, promotionId: string) {
  const user = await flashActor(actor, PERMISSIONS.FLASH_LEVEL_MANAGE);
  return prisma.$transaction(async (tx) => {
    const row = await tx.flashAnzanPromotion.findFirst({
      where: {
        id: promotionId,
        instituteId: user.instituteId,
        attempt: { recipient: { assignment: assignmentScope(user) } },
      },
    });
    if (!row)
      throw new FlashError("Promotion not found in your authorized groups.");
    await lockStudent(tx, row.studentId);
    await lockFlashLevels(tx, user.instituteId);
    if (user.role === "TEACHER") {
      const attempt = await tx.flashAnzanAttempt.findUniqueOrThrow({
        where: { id: row.attemptId },
        include: { recipient: { include: { assignment: true } } },
      });
      await lockTeacherGroup(
        tx,
        user,
        attempt.recipient.assignment.originGroupId,
      );
    }
    const changed = await tx.flashAnzanPromotion.updateMany({
      where: { id: row.id, status: "PENDING" },
      data: {
        status: "APPROVED",
        approvedAt: new Date(),
        approvedById: user.id,
      },
    });
    if (!changed.count) return;
    if (row.toLevelId) {
      if (
        !(await tx.flashAnzanLevel.count({
          where: {
            id: row.toLevelId,
            instituteId: user.instituteId,
            isActive: true,
          },
        }))
      )
        throw new FlashError(
          "The next Flash level is inactive. Activate it before approval.",
        );
      const changedProgress = await tx.flashAnzanProgress.updateMany({
        where: {
          studentId: row.studentId,
          instituteId: user.instituteId,
          levelId: row.fromLevelId,
        },
        data: { levelId: row.toLevelId },
      });
      if (!changedProgress.count)
        throw new FlashError(
          "Student Flash progress changed. Review before approving.",
        );
    }
    await event(tx, user, "PROMOTION_APPROVED", row.id);
  });
}

export type FlashStudentView = {
  id: string;
  status: string;
  name: string;
  serverNow: number;
  serverReceivedAt: number;
  startedAt: number;
  answerMode: "EACH" | "END";
  soundEnabled: boolean;
  windows: ReturnType<typeof flashWindows>;
  question: { position: number; terms: number[]; locked: boolean } | null;
  answers: {
    position: number;
    studentAnswer: number | null;
    correctAnswer?: number;
    isCorrect?: boolean;
  }[];
  accuracy: number;
  correctCount: number;
  qualified: boolean;
};
export async function studentFlashState(
  actor: Actor,
  id: string,
  command?: { position: number; answer: number | null } | "interrupt",
): Promise<FlashStudentView> {
  const receivedAt = Date.now();
  const user = await flashActor(actor, PERMISSIONS.FLASH_SUBMIT);
  return prisma.$transaction(async (tx) => {
    await lockStudent(tx, user.id);
    let attempt = await tx.flashAnzanAttempt.findFirst({
      where: {
        id,
        instituteId: user.instituteId,
        recipient: { studentId: user.id },
      },
      include: {
        answers: { orderBy: { position: "asc" } },
        recipient: { include: { assignment: true } },
      },
    });
    if (!attempt) throw new FlashError("Attempt not found.");
    await tx.$queryRaw`SELECT id FROM flash_anzan_assignment WHERE id=${attempt.recipient.assignmentId} FOR SHARE`;
    const a = await tx.flashAnzanAssignment.findUniqueOrThrow({
        where: { id: attempt.recipient.assignmentId },
      }),
      config = snapshot(a.snapshot),
      windows = flashWindows(config),
      now = new Date(),
      elapsed = now.getTime() - attempt.startedAt.getTime();
    if (attempt.status === "IN_PROGRESS") {
      if (command === "interrupt" || a.status !== "ACTIVE")
        await finishAttempt(tx, user, id, "INTERRUPTED");
      else {
        if (command) {
          const position = integer(
            command.position,
            0,
            config.questions.length - 1,
            "Question",
          );
          if (command.answer !== null)
            integer(command.answer, -49999950, 49999950, "Answer");
          const answer = attempt.answers[position],
            w = windows[position];
          const receivedElapsed = receivedAt - attempt.startedAt.getTime();
          if (!answer.lockedAt) {
            if (receivedElapsed < w.answerStart)
              throw new FlashError("Wait until the answer phase to submit.");
            const studentAnswer =
              receivedElapsed < w.answerEnd ? command.answer : null;
            await tx.flashAnzanAnswer.update({
              where: { id: answer.id },
              data: {
                studentAnswer,
                isCorrect:
                  studentAnswer !== null &&
                  studentAnswer === answer.correctAnswer,
                lockedAt: now,
              },
            });
          }
        }
        // Lock expired windows even if the client did not submit. They cannot be reopened.
        await tx.flashAnzanAnswer.updateMany({
          where: {
            attemptId: id,
            lockedAt: null,
            position: {
              in: windows
                .filter((w) => elapsed >= w.answerEnd)
                .map((w) => w.position),
            },
          },
          data: { lockedAt: now },
        });
        if (elapsed >= windows.at(-1)!.end)
          await finishAttempt(tx, user, id, "COMPLETED");
      }
      attempt = await tx.flashAnzanAttempt.findUniqueOrThrow({
        where: { id },
        include: {
          answers: { orderBy: { position: "asc" } },
          recipient: { include: { assignment: true } },
        },
      });
    }
    const terminal = attempt.status !== "IN_PROGRESS";
    // Preload exactly one upcoming sequence during countdown/gap. No answer keys.
    const current = windows.find((w) => elapsed < w.answerEnd);
    return {
      id,
      status: attempt.status,
      name: config.name,
      serverNow: Date.now(),
      serverReceivedAt: receivedAt,
      startedAt: attempt.startedAt.getTime(),
      answerMode: config.answerMode,
      soundEnabled: config.soundEnabled,
      windows,
      question:
        !terminal && current
          ? {
              position: current.position,
              terms: config.questions[current.position].terms,
              locked: !!attempt.answers[current.position].lockedAt,
            }
          : null,
      answers: attempt.answers.map((answer) => ({
        position: answer.position,
        studentAnswer: answer.studentAnswer,
        ...(terminal || (config.answerMode === "EACH" && answer.lockedAt)
          ? { correctAnswer: answer.correctAnswer, isCorrect: answer.isCorrect }
          : {}),
      })),
      accuracy: attempt.accuracy,
      correctCount: attempt.correctCount,
      qualified: attempt.qualified,
    };
  });
}

export async function flashWorkspace(actor: Actor) {
  const user = await flashActor(actor, FLASH_STAFF_PERMISSIONS);
  const [manage, assign, present, report, manageLevels] = await Promise.all(
    FLASH_STAFF_PERMISSIONS.map((p) => can(user, p)),
  );
  const [sets, levels, groups, assignments, promotions] = await Promise.all([
    manage || assign || present
      ? prisma.flashAnzanSet.findMany({
          where: setScope(user),
          orderBy: { updatedAt: "desc" },
          include: { _count: { select: { questions: true } } },
        })
      : Promise.resolve([]),
    prisma.flashAnzanLevel.findMany({
      where: { instituteId: user.instituteId },
      orderBy: { orderIndex: "asc" },
    }),
    assign
      ? prisma.group.findMany({
          where:
            user.role === "TEACHER"
              ? teacherGroupScope(user)
              : { instituteId: user.instituteId },
          orderBy: { name: "asc" },
          select: {
            id: true,
            name: true,
            students: {
              where: { role: "STUDENT", isActive: true },
              select: { id: true, name: true },
            },
          },
        })
      : Promise.resolve([]),
    report || assign
      ? prisma.flashAnzanAssignment.findMany({
          where: assignmentScope(user),
          orderBy: { createdAt: "desc" },
          include: {
            level: true,
            originGroup: { select: { name: true } },
            recipients: {
              include: {
                student: { select: { name: true } },
                attempts: {
                  ...(report ? {} : { where: { id: { in: [] as string[] } } }),
                  orderBy: { attemptNumber: "desc" },
                  include: { answers: { orderBy: { position: "asc" } } },
                },
              },
            },
          },
        })
      : Promise.resolve([]),
    manageLevels
      ? prisma.flashAnzanPromotion.findMany({
          where: {
            instituteId: user.instituteId,
            status: "PENDING",
            attempt: { recipient: { assignment: assignmentScope(user) } },
          },
          include: {
            attempt: {
              include: {
                recipient: { include: { student: { select: { name: true } } } },
              },
            },
          },
        })
      : Promise.resolve([]),
  ]);
  return { user, sets, levels, groups, assignments, promotions };
}
export async function studentFlashWorkspace(actor: Actor) {
  const user = await flashActor(actor, PERMISSIONS.FLASH_SUBMIT);
  const [recipients, progress, history] = await Promise.all([
    prisma.flashAnzanAssignmentRecipient.findMany({
      where: { studentId: user.id, instituteId: user.instituteId },
      orderBy: { createdAt: "desc" },
      include: {
        assignment: {
          select: {
            id: true,
            snapshot: true,
            status: true,
            opensAt: true,
            dueAt: true,
            attemptLimit: true,
            level: { select: { name: true } },
          },
        },
        attempts: {
          select: {
            id: true,
            attemptNumber: true,
            status: true,
            accuracy: true,
            qualified: true,
            completedAt: true,
          },
          orderBy: { attemptNumber: "desc" },
        },
      },
    }),
    prisma.flashAnzanProgress.findUnique({
      where: { studentId: user.id },
      include: { level: true },
    }),
    prisma.flashAnzanPromotion.findMany({
      where: { studentId: user.id, instituteId: user.instituteId },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  return {
    user,
    progress,
    history,
    serverNow: Date.now(),
    recipients: recipients.map((r) => ({
      ...r,
      assignment: {
        ...r.assignment,
        snapshot: undefined,
        name: snapshot(r.assignment.snapshot).name,
        questionCount: snapshot(r.assignment.snapshot).questions.length,
      },
    })),
  };
}
