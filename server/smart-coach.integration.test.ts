import { randomUUID } from "node:crypto";
import { beforeAll, afterAll, it, expect, vi, describe } from "vitest";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/lib/generated/prisma/client";
import { defaults } from "@/lib/smart-coach/progress";
import { task, starter } from "@/lib/smart-coach/lessons";
import { coachActivity } from "./coach-activity";
import { begin, finish, learner } from "./smart-coach";
import { grant, redeem, readPassport } from "./coach-pass";

const ctx = vi.hoisted(() => ({ db: null as unknown as PrismaClient }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({
  get prisma() {
    return ctx.db;
  },
}));
const url = process.env.CLASS_PERFORMANCE_TEST_DATABASE_URL;
describe.skipIf(!url)("Coach · isolated PostgreSQL", () => {
  const instituteId = randomUUID(),
    studentId = randomUUID(),
    peer = randomUUID();
  const owner = { studentId, instituteId };
  const enabled = { ...defaults, enabled: true, guardian: true };
  beforeAll(async () => {
    const u = new URL(url!);
    if (
      !["localhost", "127.0.0.1"].includes(u.hostname) ||
      !/^\/swiftmath_cp_regression_\d+$/.test(u.pathname)
    )
      throw Error("Local fixture only");
    ctx.db = new PrismaClient({
      adapter: new PrismaPg({ connectionString: url! }),
    });
    await ctx.db.institute.create({
      data: {
        id: instituteId,
        slug: instituteId,
        name: "Synthetic Coach",
        users: {
          create: [studentId, peer].map((id) => ({
            id,
            name: "Child",
            role: "STUDENT",
            email: id + "@example.invalid",
          })),
        },
      },
    });
  });
  afterAll(async () => {
    await ctx.db?.$disconnect();
  });
  it("fails closed with no configuration or unavailable lessons", async () => {
    expect(await begin(owner, "first")).toBeNull();
    await ctx.db.institute.update({
      where: { id: instituteId },
      data: { coachPolicy: enabled },
    });
    expect(await begin(owner, "plus")).toBeNull();
    expect(await learner({ ...owner, instituteId: "another" })).toBeNull();
    expect(await grant("another", studentId, "admin", true)).toBeNull();
  });
  it("serializes duplicate submissions, checks ownership, ignores client score claims", async () => {
    const [run, duplicate] = await Promise.all([
      begin(owner, "first"),
      begin(owner, "first"),
    ]);
    expect(run?.id).toBe(duplicate?.id);
    const checks = [0, 1, 2, 3].map((i) => [
      { hint: 0, path: task(starter[0], 0, i).steps, xp: 900, mastered: true },
    ]);
    expect(
      await finish({ ...owner, studentId: peer }, run!.id, checks, 10),
    ).toBeNull();
    expect(
      await finish(
        owner,
        run!.id,
        [[{ hint: 0, path: [9] }], ...checks.slice(1)],
        10,
      ),
    ).toBeNull();
    const results = await Promise.all([
      finish(owner, run!.id, checks, 3000),
      finish(owner, run!.id, checks, 3000),
    ]);
    expect(await coachActivity(instituteId)).toMatchObject({
      started: 1,
      first: 1,
      dayOne: 1,
      firstWeek: 1,
      returning: 0,
      eligible28: 0,
      active28: 0,
      independent: 1,
    });
    expect((await coachActivity("unrelated")).started).toBe(0);
    expect(results[0]?.report.stars).toBe(2);
    expect(results[1]?.report.skills[0].runs).toBe(1);
    expect(results[0]?.report.skills[0].mastered).toBe(false);
    expect(results[0]?.result.seconds).toBeLessThan(3000);
    expect((await learner(owner))?.report.next.id).toBe("five");
  });
  it("limits each grant to one redemption and checks revocation and tenant status", async () => {
    const code = await grant(instituteId, studentId, "admin", true);
    expect(await readPassport(code!)).toBeNull();
    const secret = await redeem(code!);
    expect(await redeem(code!)).toBeNull();
    expect((await readPassport(secret!))?.name).toBe("Child");
    await ctx.db.institute.update({
      where: { id: instituteId },
      data: { isActive: false },
    });
    expect(await readPassport(secret!)).toBeNull();
    await ctx.db.institute.update({
      where: { id: instituteId },
      data: { isActive: true },
    });
    await grant(instituteId, studentId, "admin", false);
    expect(await readPassport(secret!)).toBeNull();
  });

  it("serializes simultaneous grants, rejects expiry and blocks stale versions", async () => {
    const codes = await Promise.all([
      grant(instituteId, studentId, "a", true),
      grant(instituteId, studentId, "b", true),
    ]);
    const sessions = await Promise.all(codes.map((v) => redeem(v!)));
    expect(sessions.filter(Boolean)).toHaveLength(1);
    await ctx.db.coachPass.updateMany({
      where: owner,
      data: { expiresAt: new Date(0) },
    });
    expect(await readPassport(sessions.find(Boolean)!)).toBeNull();
    const pending = await begin(owner, "five");
    await ctx.db.institute.update({
      where: { id: instituteId },
      data: { coachPolicy: { ...enabled, curriculum: "obsolete" } },
    });
    expect(await learner(owner)).toBeNull();
    expect(await finish(owner, pending!.id, [], 0)).toBeNull();
    expect(await grant(instituteId, studentId, "a", true)).toBeNull();
  });
});
