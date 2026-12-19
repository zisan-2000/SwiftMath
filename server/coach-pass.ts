import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { policy } from "@/lib/smart-coach/progress";
import { historySelect, report } from "./smart-coach";

const token = () => randomBytes(24).toString("base64url");
const hash = (secret: string) =>
  createHash("sha256").update(secret).digest("hex");
const live = {
  role: "STUDENT",
  isActive: true,
  institute: { isActive: true },
} as const;
export async function grant(
  instituteId: string,
  studentId: string,
  verifiedBy: string,
  issue: boolean,
) {
  const owner = { studentId, instituteId };
  return prisma.$transaction(async (db) => {
    await db.$queryRaw`SELECT id FROM institute WHERE id=${instituteId} FOR SHARE`;
    await db.$queryRaw`SELECT id FROM "user" WHERE id=${studentId} AND "instituteId"=${instituteId} FOR UPDATE`;
    const user = await db.user.findFirst({
      where: { ...live, id: studentId, instituteId },
      select: { institute: { select: { coachPolicy: true } } },
    });
    const p = policy(user?.institute.coachPolicy);
    if (!user || (issue && (!p.enabled || !p.guardian))) return null;
    await db.coachPass.deleteMany({ where: owner });
    if (!issue) return "";
    const code = token();
    await db.coachPass.create({
      data: {
        ...owner,
        digest: hash(code),
        verifiedBy,
        expiresAt: new Date(Date.now() + 900000),
      },
    });
    return code;
  });
}
export async function redeem(code: string) {
  if (!/^[a-zA-Z0-9_-]{32}$/.test(code)) return null;
  const secret = token();
  const changed = await prisma.coachPass.updateMany({
    where: {
      digest: hash(code),
      expiresAt: { gt: new Date() },
      redeemed: false,
      student: live,
    },
    data: {
      digest: hash(secret),
      redeemed: true,
      expiresAt: new Date(Date.now() + 86400000),
    },
  });
  return changed.count === 1 ? secret : null;
}
export async function readPassport(secret: string) {
  const pass = await prisma.coachPass.findFirst({
    where: {
      digest: hash(secret),
      redeemed: true,
      expiresAt: { gt: new Date() },
      student: live,
    },
    select: {
      student: {
        select: {
          ...historySelect,
          name: true,
          institute: { select: { name: true, coachPolicy: true } },
        },
      },
    },
  });
  if (!pass) return null;
  const { student } = pass;
  const p = policy(student.institute.coachPolicy);
  if (!p.enabled || !p.guardian) return null;
  return {
    name: student.name,
    institute: student.institute.name,
    policy: p,
    report: report(p, student),
  };
}
export async function forget(secret: string) {
  await prisma.coachPass.deleteMany({
    where: { digest: hash(secret), redeemed: true },
  });
}
