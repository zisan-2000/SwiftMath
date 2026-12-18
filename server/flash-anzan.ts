import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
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
  constrainSession, defaultSoundPolicy, readPolicy, readPreference, readSession, resolveMix,
  soundPreset, validateSession, type SoundSession, type SoundMix, type PersonalSound,
} from "@/lib/flash-sound";
import { flashAssignmentWindow, flashAttemptRestriction, flashExerciseRestriction } from "@/lib/flash-start-eligibility";
import {
  FLASH_MIN_DELIVERY_GAP_MS,
  FlashError,
  calculateFlashAnswer,
  flashSequenceReleaseAt,
  flashWindows,
  integer,
  meetsFlashProgression,
  qualifiesFlash,
  validateFlashRule,
  validateFlashSet,
  type FlashRule,
  type FlashPlaybackReceipt,
  type FlashSequenceResponse,
  type FlashSetInput,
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
async function policyFor(db: Tx, instituteId: string) {
  const { flashSoundPolicy } = await db.institute.findUniqueOrThrow({
    where: { id: instituteId }, select: { flashSoundPolicy: true },
  });
  return flashSoundPolicy == null ? defaultSoundPolicy : readPolicy(flashSoundPolicy);
}

export async function flashSoundPolicy(actor: Actor, present = false) {
  const user = await flashActor(actor, present ? PERMISSIONS.FLASH_PRESENT : PERMISSIONS.FLASH_MANAGE);
  return policyFor(prisma, user.instituteId);
}

export async function saveFlashSoundPolicy(actor: Actor, input: unknown) {
  const user = await flashActor(actor, PERMISSIONS.FLASH_MANAGE);
  if (user.role !== "ADMIN") throw new FlashError("Only institute admins may change sound policy.");
  const policy = readPolicy(input);
  await prisma.$transaction(async tx => {
    await tx.institute.update({ where: { id: user.instituteId }, data: { flashSoundPolicy: policy } });
    await event(tx, user, "SOUND_POLICY_UPDATED", user.instituteId);
  });
}

export async function saveFlashPreference(actor: Actor, input: unknown) {
  const user = await flashActor(actor, PERMISSIONS.FLASH_SUBMIT);
  const preference = readPreference(input);
  await prisma.user.update({
    where: { id: user.id, instituteId: user.instituteId, role: "STUDENT" },
    data: { flashSoundPreference: preference }, select: { id: true },
  });
}

export async function getFlashPreference(actor: Actor) {
  const user = await flashActor(actor, PERMISSIONS.FLASH_SUBMIT);
  const row = await prisma.user.findUniqueOrThrow({
    where: { id: user.id }, select: { flashSoundPreference: true },
  });
  return row.flashSoundPreference == null ? undefined : readPreference(row.flashSoundPreference);
}

function assignedSounds(value: Prisma.JsonValue) {
  const settings = (value as Prisma.JsonObject).soundSettings;
  return settings == null ? null : readSession(settings);
}
function attemptWindows(config: FlashSetInput, ruleSnapshot: Prisma.JsonValue) {
  // Attempts started before a minimum gap was saved retain their assignment timing.
  const minimum = (ruleSnapshot as Prisma.JsonObject).minimumDeliveryGapMs;
  return flashWindows(config, typeof minimum === "number" ? minimum : 0);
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
  const requested = (input as { soundSettings?: unknown }).soundSettings;
  if (requested !== undefined && !data.soundEnabled)
    throw new FlashError("Choose a sound profile to configure this session.");
  const { questions, ...fields } = data;
  if (options.id) integer(options.revision, 1, 2147483646, "Revision");
  return prisma.$transaction(async (tx) => {
    const policy = await policyFor(tx, user.instituteId);
    const soundSettings = requested === undefined
      ? options.id ? undefined : soundPreset(policy)
      : validateSession(policy, requested);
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
          soundSettings,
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
            soundSettings,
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
    const config: FlashSnapshot & { soundSettings?: SoundSession } = {
      ...validateFlashSet(set),
      revision: set.revision,
    };
    if (set.soundSettings != null) {
      config.soundSettings = constrainSession(await policyFor(tx, user.instituteId), readSession(set.soundSettings));
    }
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
async function readProgressContext(db: Pick<Tx, "flashAnzanProgress" | "flashAnzanLevel" | "flashAnzanPromotion">, student: Actor) {
  const progress = await db.flashAnzanProgress.findUnique({
    where: { studentId: student.id },
    include: { level: true },
  });
  if (progress) {
    const completed = await db.flashAnzanPromotion.findUnique({
      where: {
        studentId_fromLevelId: {
          studentId: student.id,
          fromLevelId: progress.levelId,
        },
      },
    });
    if (completed?.status === "APPROVED" && completed.toLevelId === null) {
      const next = await db.flashAnzanLevel.findFirst({
        where: {
          instituteId: student.instituteId,
          isActive: true,
          orderIndex: { gt: progress.level.orderIndex },
        },
        orderBy: { orderIndex: "asc" },
      });
      return { progress, initialOrNext: next };
    }
    return { progress, initialOrNext: null };
  }
  const first = await db.flashAnzanLevel.findFirst({
    where: { instituteId: student.instituteId, isActive: true },
    orderBy: { orderIndex: "asc" },
  });
  return { progress, initialOrNext: first };
}

async function initializeProgress(tx: Tx, student: Actor) {
  const { progress, initialOrNext } = await readProgressContext(tx, student);
  if (progress) {
    if (!initialOrNext) return progress;
    const updated = await tx.flashAnzanProgress.update({
      where: { studentId: student.id },
      data: { levelId: initialOrNext.id },
      include: { level: true },
    });
    await event(tx, student, "PATH_EXTENDED", initialOrNext.id, {
      fromLevelId: progress.levelId,
      toLevelId: initialOrNext.id,
    });
    return updated;
  }
  if (!initialOrNext)
    throw new FlashError(
      "Your teacher needs to configure a Flash Anzan level first.",
    );
  return tx.flashAnzanProgress.create({
    data: {
      studentId: student.id,
      instituteId: student.instituteId,
      levelId: initialOrNext.id,
    },
    include: { level: true },
  });
}
export async function startFlashAttempt(actor: Actor, recipientId: string) {
  const receivedAt = Date.now();
  const user = await flashActor(actor, PERMISSIONS.FLASH_START);
  if (!(await can(user, PERMISSIONS.FLASH_SUBMIT)))
    throw new FlashError("You do not have permission for this Flash Anzan activity.");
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
    if (flashAssignmentWindow(a, now.getTime()) !== "open")
      throw new FlashError(
        "This assignment is unavailable, canceled or past its due time.",
      );
    const active = recipient.attempts.find((a) => a.status === "IN_PROGRESS");
    if (active) return { id: active.id, fresh: false as const }; // Idempotent double Start; no replay permit.
    const otherAttempt = await tx.flashAnzanAttempt.count({
        where: { recipient: { studentId: user.id }, status: "IN_PROGRESS" },
      });
    const capacity = flashAttemptRestriction(otherAttempt > 0, recipient.attempts.length, a.attemptLimit);
    if (capacity === "other-attempt")
      throw new FlashError("Finish your current Flash Anzan attempt first.");
    if (capacity === "exhausted")
      throw new FlashError("You have used all attempts for this assignment.");
    const progress = await initializeProgress(tx, user);
    const config = snapshot(a.snapshot);
    const [policy, owner] = await Promise.all([
      policyFor(tx, user.instituteId),
      tx.user.findUniqueOrThrow({ where: { id: user.id }, select: { flashSoundPreference: true } }),
    ]);
    const minimumDeliveryGapMs = FLASH_MIN_DELIVERY_GAP_MS;
    const windows = flashWindows(config, minimumDeliveryGapMs);
    const endMs = windows.at(-1)!.end;
    const startedAt = new Date();
    const eligibility = flashExerciseRestriction({
      levelId: a.levelId, levelActive: a.level.isActive, effectiveLevelId: progress.levelId,
      dueAt: a.dueAt, now: startedAt.getTime(), durationMs: endMs,
    });
    if (eligibility === "inactive-level" || eligibility === "different-level")
      throw new FlashError(
        `This assignment is for ${a.level.name}. Your current Flash level is ${progress.level.name}.`,
      );
    if (eligibility === "too-late")
      throw new FlashError(
        "There is not enough time left before the due time to start this set.",
      );
    const attempt = await tx.flashAnzanAttempt.create({
      data: {
        instituteId: user.instituteId,
        recipientId,
        attemptNumber: recipient.attempts.length + 1,
        levelIdSnapshot: a.levelId,
        ruleSnapshot: { ...validateFlashRule(a.level), minimumDeliveryGapMs },
        startedAt,
        expiresAt: new Date(startedAt.getTime() + endMs),
        answers: {
          create: config.questions.map((q, position) => ({
            position,
            correctAnswer: calculateFlashAnswer(q.terms),
          })),
        },
      },
    });
    await event(tx, user, "ATTEMPT_STARTED", attempt.id);
    const initial: FlashStudentView = {
      id: attempt.id,
      name: config.name,
      status: attempt.status,
      serverNow: Date.now(),
      serverReceivedAt: receivedAt,
      startedAt: startedAt.getTime(),
      windows,
      answerMode: config.answerMode,
      soundEnabled: config.soundEnabled,
      soundMix: resolveMix(policy, assignedSounds(a.snapshot), config.soundEnabled),
      personalSound: owner.flashSoundPreference == null ? undefined : readPreference(owner.flashSoundPreference),
      question: {
        position: 0,
        terms: config.questions[0].terms,
        locked: false,
        playbackToken: playbackToken(user, attempt.id, 0),
      },
      answers: windows.map(({ position }) => ({ position, studentAnswer: null })),
      accuracy: 0,
      correctCount: 0,
      qualified: false,
    };
    return { id: attempt.id, fresh: true as const, initial };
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
  if (status === "COMPLETED") {
    const played = await tx.flashAnzanEvent.count({
      where: {
        id: { in: config.questions.map((_, position) => playbackEventId(id, position)) },
        instituteId: user.instituteId,
        actorId: user.id,
        targetId: id,
        kind: "ROUND_PLAYBACK_ACKNOWLEDGED",
      },
    });
    if (played !== config.questions.length) status = "INTERRUPTED";
  }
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
  soundMix?: SoundMix;
  personalSound?: PersonalSound;
  id: string;
  status: string;
  name: string;
  serverNow: number;
  serverReceivedAt: number;
  startedAt: number;
  answerMode: "EACH" | "END";
  soundEnabled: boolean;
  windows: ReturnType<typeof flashWindows>;
  question: { position: number; terms: number[]; locked: boolean; playbackToken?: string } | null;
  playbackAcknowledged?: number;
  playbackRetryAfterMs?: number;
  answers: {
    position: number;
    studentAnswer: number | null;
    correctAnswer?: number;
    isCorrect?: boolean;
  }[];
  accuracy: number;
  correctCount: number;
  qualified: boolean;
  resultDetails?: { attemptNumber: number; completedAt: string | null; minAccuracy: number };
};

function studentAttemptScope(user: Actor, id: string) {
  return { id, instituteId: user.instituteId, recipient: { studentId: user.id } };
}

function playbackEventId(attemptId: string, position: number) {
  return `flash-playback:${attemptId}:${position}`;
}

function playbackToken(user: Actor, attemptId: string, position: number) {
  const secret = process.env.BETTER_AUTH_SECRET ?? process.env.AUTH_SECRET;
  if (!secret) throw new Error("Flash playback requires the authentication signing secret.");
  return createHmac("sha256", secret)
    .update(JSON.stringify(["flash-playback-v1", user.instituteId, user.id, attemptId, position]))
    .digest("hex");
}

async function acknowledgeFlashPlayback(
  tx: Tx, user: Actor, id: string, receipt: FlashPlaybackReceipt,
  windows: ReturnType<typeof flashWindows>, receivedElapsed: number,
) {
  const position = integer(receipt.position, 0, windows.length - 1, "Question");
  const token = receipt.token;
  if (typeof token !== "string" || !/^[0-9a-f]{64}$/.test(token)
    || !timingSafeEqual(Buffer.from(token, "hex"), Buffer.from(playbackToken(user, id, position), "hex"))) {
    throw new FlashError("Playback confirmation is invalid.");
  }
  const { answerStart } = windows[position];
  if (receivedElapsed < answerStart) return { playbackRetryAfterMs: answerStart - receivedElapsed };
  if (receivedElapsed >= windows.at(-1)!.end) return {};
  await tx.flashAnzanEvent.createMany({
    data: [{
      id: playbackEventId(id, position), kind: "ROUND_PLAYBACK_ACKNOWLEDGED",
      instituteId: user.instituteId, actorId: user.id, targetId: id,
      details: { position, receivedElapsed },
    }],
    skipDuplicates: true,
  });
  return { playbackAcknowledged: position };
}

export async function studentFlashSequence(
  actor: Actor,
  id: string,
  requestedPosition: number,
): Promise<FlashSequenceResponse> {
  const user = await flashActor(actor, PERMISSIONS.FLASH_SUBMIT);
  const position = integer(requestedPosition, 1, 49, "Question");
  const attempt = await prisma.flashAnzanAttempt.findFirst({
    where: { ...studentAttemptScope(user, id), status: "IN_PROGRESS" },
    select: {
      startedAt: true,
      ruleSnapshot: true,
      recipient: { select: { assignment: { select: { status: true, snapshot: true } } } },
    },
  });
  if (!attempt || attempt.recipient.assignment.status !== "ACTIVE") {
    return { status: "unavailable" };
  }
  const config = snapshot(attempt.recipient.assignment.snapshot);
  const windows = attemptWindows(config, attempt.ruleSnapshot);
  const elapsed = Date.now() - attempt.startedAt.getTime();
  const current = windows.find((window) => elapsed < window.end);
  const next = windows[position];
  if (!current || !next || elapsed >= next.answerStart
    || (position !== current.position && position !== current.position + 1)) {
    return { status: "unavailable" };
  }
  const releaseAt = flashSequenceReleaseAt(windows, position);
  if (elapsed < releaseAt) return { status: "early", retryAfterMs: releaseAt - elapsed };
  return {
    status: "ready",
    sequence: {
      position, terms: config.questions[position].terms,
      ...(elapsed < next.start + next.numberIntervalMs ? { playbackToken: playbackToken(user, id, position) } : {}),
    },
  };
}

export async function studentFlashState(
  actor: Actor,
  id: string,
  command?: { position: number; answer: number | null } | "interrupt",
  receipt?: FlashPlaybackReceipt,
): Promise<FlashStudentView> {
  const receivedAt = Date.now();
  const user = await flashActor(actor, PERMISSIONS.FLASH_SUBMIT);
  return prisma.$transaction(async (tx) => {
    await lockStudent(tx, user.id);
    let attempt = await tx.flashAnzanAttempt.findFirst({
      where: studentAttemptScope(user, id),
      include: {
        answers: { orderBy: { position: "asc" } },
        recipient: { include: { assignment: true } },
      },
    });
    if (!attempt) throw new FlashError("Attempt not found.");
    await tx.$queryRaw`SELECT id FROM flash_anzan_assignment WHERE id=${attempt.recipient.assignmentId} FOR SHARE`;
    const a = await tx.flashAnzanAssignment.findUniqueOrThrow({
        where: { id: attempt.recipient.assignmentId },
        include: { institute: { select: { flashSoundPolicy: true } } },
      }),
      config = snapshot(a.snapshot),
      windows = attemptWindows(config, attempt.ruleSnapshot),
      now = new Date(),
      elapsed = now.getTime() - attempt.startedAt.getTime();
    let playback: Pick<FlashStudentView, "playbackAcknowledged" | "playbackRetryAfterMs"> = {};
    if (attempt.status === "IN_PROGRESS") {
      if (command === "interrupt" || a.status !== "ACTIVE")
        await finishAttempt(tx, user, id, "INTERRUPTED");
      else {
        const receivedElapsed = receivedAt - attempt.startedAt.getTime();
        if (receipt) playback = await acknowledgeFlashPlayback(tx, user, id, receipt, windows, receivedElapsed);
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
    // The page loader and state action share the same release boundary as sequence reads.
    const current = windows.find((w) =>
      elapsed < w.answerEnd && elapsed >= flashSequenceReleaseAt(windows, w.position),
    );
    return {
      id,
      status: attempt.status,
      name: config.name,
      serverNow: Date.now(),
      serverReceivedAt: receivedAt,
      startedAt: attempt.startedAt.getTime(),
      answerMode: config.answerMode,
      soundEnabled: config.soundEnabled,
      soundMix: resolveMix(a.institute.flashSoundPolicy == null ? defaultSoundPolicy : readPolicy(a.institute.flashSoundPolicy),
        assignedSounds(a.snapshot), config.soundEnabled),
      windows,
      ...playback,
      question:
        !terminal && current
          ? {
              position: current.position,
              terms: config.questions[current.position].terms,
              locked: !!attempt.answers[current.position].lockedAt,
              ...(elapsed < current.start + current.numberIntervalMs ? { playbackToken: playbackToken(user, id, current.position) } : {}),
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
      ...(terminal ? {
        resultDetails: {
          attemptNumber: attempt.attemptNumber,
          completedAt: attempt.completedAt?.toISOString() ?? null,
          minAccuracy: (attempt.ruleSnapshot as unknown as FlashRule).minAccuracy,
        },
      } : {}),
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
type FlashExerciseStatus = Exclude<ReturnType<typeof flashAssignmentWindow>, "open">
  | NonNullable<ReturnType<typeof flashAttemptRestriction> | ReturnType<typeof flashExerciseRestriction>>
  | "ready" | "check-attempt" | "start-denied";

export async function studentFlashWorkspace(actor: Actor) {
  const user = await flashActor(actor, PERMISSIONS.FLASH_SUBMIT);
  const [recipients, { progress, initialOrNext }, history, canStart] = await Promise.all([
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
            level: { select: { id: true, name: true, isActive: true } },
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
            startedAt: true,
            expiresAt: true,
          },
          orderBy: { attemptNumber: "desc" },
        },
      },
    }),
    readProgressContext(prisma, user),
    prisma.flashAnzanPromotion.findMany({
      where: { studentId: user.id, instituteId: user.instituteId },
      orderBy: { createdAt: "desc" },
    }),
    can(user, PERMISSIONS.FLASH_START),
  ]);
  const now = Date.now();
  const openAttempts = recipients.flatMap((recipient) =>
    recipient.attempts.filter((attempt) => attempt.status === "IN_PROGRESS"),
  );
  const liveAttempt = openAttempts.find((attempt) => attempt.expiresAt.getTime() > now);
  const attemptToCheck = liveAttempt ?? openAttempts.at(0);
  const effectiveLevel = initialOrNext ?? progress?.level;
  return {
    user,
    level: progress?.level ?? initialOrNext,
    levelPending: initialOrNext && progress ? initialOrNext.name : null,
    history,
    attemptToCheck,
    recipients: recipients.map(({ id, assignment, attempts }) => {
      const { snapshot: value, ...metadata } = assignment;
      const config = snapshot(value);
      const windows = flashWindows(config, FLASH_MIN_DELIVERY_GAP_MS);
      const durationMs = windows.at(-1)!.end;
      const window = flashAssignmentWindow(assignment, now);
      const ownOpenAttempt = attempts.find((attempt) => attempt.status === "IN_PROGRESS");
      const capacity = flashAttemptRestriction(!!liveAttempt && !ownOpenAttempt, attempts.length, assignment.attemptLimit);
      const exerciseRestriction = flashExerciseRestriction({
        levelId: assignment.level.id,
        levelActive: assignment.level.isActive,
        effectiveLevelId: effectiveLevel?.id,
        dueAt: assignment.dueAt, now, durationMs,
      });
      const eligibility: { status: FlashExerciseStatus } = {
        status: ownOpenAttempt ? "check-attempt"
          : window !== "open" ? window
            : !canStart ? "start-denied"
              : capacity ?? exerciseRestriction ?? "ready",
      };
      const intervals = windows.map(({ numberIntervalMs }) => numberIntervalMs);
      const answers = windows.map(({ answerDurationMs }) => answerDurationMs);
      const gaps = windows.slice(0, -1).map(({ questionGapMs }) => questionGapMs);
      const termCounts = config.questions.map(({ terms }) => terms.length);
      return {
        id, ...eligibility, attempts,
        remainingAttempts: Math.max(0, assignment.attemptLimit - attempts.length),
        assignment: {
          ...metadata,
          name: config.name,
          questionCount: config.questions.length,
          answerMode: config.answerMode,
          durationMs,
          pace: { min: Math.min(...intervals), max: Math.max(...intervals) },
          answerTime: { min: Math.min(...answers), max: Math.max(...answers) },
          deliveryGap: gaps.length ? { min: Math.min(...gaps), max: Math.max(...gaps) } : null,
          terms: { min: Math.min(...termCounts), max: Math.max(...termCounts) },
        },
      };
    }),
  };
}
