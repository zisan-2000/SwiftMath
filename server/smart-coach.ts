import "server-only";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/lib/generated/prisma/client";
import { starter } from "@/lib/smart-coach/lessons";
import {
  policy,
  score,
  summarize,
  type Policy,
  type Result,
  type Check,
} from "@/lib/smart-coach/progress";

type Db = Prisma.TransactionClient;
type Owner = { studentId: string; instituteId: string };
export const historySelect = {
  coachRuns: {
    select: { lesson: true, version: true, completedAt: true, evidence: true },
  },
  coachGuidance: {
    select: {
      lesson: true,
      version: true,
      assignedAt: true,
      physicalAt: true,
      note: true,
    },
  },
} satisfies Prisma.UserSelect;
type History = Prisma.UserGetPayload<{ select: typeof historySelect }>;

export function report(p: Policy, h: History) {
  return summarize(
    p,
    h.coachRuns
      .filter((r) => r.completedAt)
      .map((r) => ({
        lesson: r.lesson,
        version: r.version,
        at: r.completedAt!.getTime(),
        result: r.evidence as Result,
      })),
    h.coachGuidance.map((g) => ({
      lesson: g.lesson,
      version: g.version,
      assigned: g.assignedAt?.getTime() ?? 0,
      physical: g.physicalAt?.getTime() ?? 0,
      note: g.note,
    })),
    Date.now(),
    h.coachRuns.filter((r) => !r.completedAt),
  );
}

export async function learner(owner: Owner, db: Db = prisma) {
  const user = await db.user.findFirst({
    where: {
      id: owner.studentId,
      instituteId: owner.instituteId,
      role: "STUDENT",
      isActive: true,
      institute: { isActive: true },
    },
    select: { ...historySelect, institute: { select: { coachPolicy: true } } },
  });
  const p = policy(user?.institute.coachPolicy);
  if (!user || !p.enabled) return null;
  return { policy: p, report: report(p, user) };
}

async function locked<T>(
  owner: Owner,
  work: (
    db: Db,
    data: NonNullable<Awaited<ReturnType<typeof learner>>>,
  ) => Promise<T>,
) {
  return prisma.$transaction(async (db) => {
    await db.$queryRaw`SELECT id FROM institute WHERE id=${owner.instituteId} FOR SHARE`;
    await db.$queryRaw`SELECT id FROM "user" WHERE id=${owner.studentId} AND "instituteId"=${owner.instituteId} FOR UPDATE`;
    const data = await learner(owner, db);
    return data ? work(db, data) : null;
  });
}
export async function begin(owner: Owner, id: string) {
  return locked(owner, async (db, data) => {
    const skill = data.report.skills.find((s) => s.id === id && s.unlocked);
    if (!skill) return null;
    const key = { ...owner, lesson: id, version: starter[skill.index].version };
    const open = await db.coachRun.findFirst({
      where: { ...key, completedAt: null },
    });
    if (open)
      return {
        id: open.id,
        variant: open.variant,
        lesson: id,
        version: open.version,
      };
    return db.coachRun.create({
      data: { ...key, variant: skill.runs },
      select: { id: true, variant: true, lesson: true, version: true },
    });
  });
}

export async function finish(
  owner: Owner,
  id: string,
  checks: Check[][],
  seconds: number,
) {
  if (typeof id !== "string" || id.length !== 36) return null;
  return locked(owner, async (db, data) => {
    const run = await db.coachRun.findFirst({ where: { ...owner, id } });
    const skill = data.report.skills.find(
      (s) => s.id === run?.lesson && s.unlocked,
    );
    if (!run || !skill || run.version !== starter[skill.index].version)
      return null;
    if (run.completedAt) return { ...data, result: run.evidence as Result };
    const completedAt = new Date();
    const elapsed = Math.max(
      0,
      Math.round((+completedAt - +run.startedAt) / 1000),
    );
    let result: Result;
    try {
      result = score(starter[skill.index], run.variant, checks, seconds);
    } catch {
      return null;
    }
    result.seconds = Math.min(result.seconds, elapsed, 1800);
    await db.coachRun.update({
      where: { id },
      data: { completedAt, evidence: result },
    });
    const updated = await learner(owner, db);
    return updated ? { ...updated, result } : null;
  });
}
