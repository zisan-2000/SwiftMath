import "server-only";
import { prisma } from "@/lib/prisma";

// Counts only, scoped by the authenticated admin. No new event collection.
export async function coachActivity(instituteId: string) {
  const [row] = await prisma.$queryRaw<
    {
      started: number;
      first: number;
      dayOne: number;
      eligible28: number;
      active28: number;
      firstWeek: number;
      returning: number;
      independent: number;
      teachers: number;
      passports: number;
    }[]
  >`
    WITH attempts AS (
      SELECT "studentId", "completedAt", evidence,
        min("startedAt") OVER (PARTITION BY "studentId") AS joined,
        row_number() OVER(PARTITION BY "studentId" ORDER BY "startedAt",id) AS position
      FROM coach_run WHERE "instituteId"=${instituteId}
    )
    SELECT count(distinct "studentId")::int AS started,
      count(*) FILTER (WHERE position=1 AND "completedAt" IS NOT NULL)::int AS first,
      count(distinct "studentId") FILTER (WHERE "completedAt" < joined + interval '1 day')::int AS "dayOne",
      count(distinct "studentId") FILTER (WHERE joined + interval '28 days' <= CURRENT_TIMESTAMP AT TIME ZONE 'UTC')::int AS "eligible28",
      count(distinct "studentId") FILTER (WHERE joined + interval '28 days' <= CURRENT_TIMESTAMP AT TIME ZONE 'UTC'
        AND "completedAt" >= joined + interval '21 days' AND "completedAt" < joined + interval '28 days')::int AS "active28",
      count(distinct "studentId") FILTER (WHERE "completedAt" < joined + interval '7 days')::int AS "firstWeek",
      count(distinct "studentId") FILTER (WHERE "completedAt" >= joined + interval '7 days')::int AS returning,
      count(distinct "studentId") FILTER (WHERE (evidence->>'independent')::int>0)::int AS independent,
      (SELECT count(distinct "teacherId")::int FROM coach_guidance WHERE "instituteId"=${instituteId}) AS teachers,
      (SELECT count(*)::int FROM coach_pass WHERE "instituteId"=${instituteId} AND redeemed AND "expiresAt">CURRENT_TIMESTAMP AT TIME ZONE 'UTC') AS passports
    FROM attempts`;
  return row;
}
