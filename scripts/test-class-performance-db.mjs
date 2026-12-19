// Always creates a NEW local database. Never migrates, seeds or cleans the source DB.
import "dotenv/config";
import { Client } from "pg";
import { readdirSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const suite = process.argv[2] ?? "server/class-performance.integration.test.ts";
if (
  ![
    "server/class-performance.integration.test.ts",
    "server/reports.integration.test.ts",
    "server/homework-uploads.integration.test.ts",
    "server/group-assignments.integration.test.ts",
    "server/flash-anzan.integration.test.ts",
    "server/smart-coach.integration.test.ts",
    "server/student-practice.integration.test.ts",
  ].includes(suite)
)
  throw new Error("Unknown isolated test suite.");

const sourceUrl = new URL(process.env.DATABASE_URL);
if (!["localhost", "127.0.0.1", "[::1]"].includes(sourceUrl.hostname)) {
  throw new Error(
    "Run PostgreSQL regression tests against a local PostgreSQL server.",
  );
}
async function fingerprint() {
  const client = new Client({ connectionString: sourceUrl.toString() });
  await client.connect();
  try {
    await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const tables = [
      "user",
      "group",
      "scheduled_exam",
      "audit_log",
      "class_performance",
      "class_performance_entry",
      "homework_schedule",
      "homework_occurrence",
      "homework_expectation",
      "homework_submission",
      "practice_session",
    ];
    const result = await client.query(
      tables
        .map(
          (table) =>
            `SELECT '${table}' kind, count(*)::text count, md5(coalesce(string_agg(row_to_json(t)::text, '' ORDER BY t.id), '')) fingerprint FROM "${table}" t`,
        )
        .join(" UNION ALL "),
    );
    await client.query("COMMIT");
    return result.rows;
  } finally {
    await client.end();
  }
}
const before = await fingerprint();
const name = `swiftmath_cp_regression_${Date.now()}`;
const adminUrl = new URL(sourceUrl);
adminUrl.pathname = "/postgres";
const admin = new Client({ connectionString: adminUrl.toString() });
await admin.connect();
try {
  await admin.query(`CREATE DATABASE "${name}"`);
} finally {
  await admin.end();
}
const isolatedUrl = new URL(sourceUrl);
isolatedUrl.pathname = `/${name}`;
const isolated = new Client({ connectionString: isolatedUrl.toString() });
await isolated.connect();
let homeworkBefore;
const homeworkFingerprint = async () => (await isolated.query(`SELECT md5(coalesce(string_agg(row_to_json(t)::text, '' ORDER BY t.id), '')) fingerprint FROM homework_submission t`)).rows[0].fingerprint;
try {
  for (const dir of readdirSync("prisma/migrations").sort()) {
    if (dir === "migration_lock.toml") continue;
    // A genuine pre-migration fixture verifies the additive migration, not just new writes.
    if (dir === "20261101120000_protect_class_performance_history") {
      await isolated.query(`
        INSERT INTO institute(id,slug,name,"updatedAt") VALUES ('migration-institute','migration-institute','Legacy',now());
        INSERT INTO "user"(id,name,email,role,"instituteId","updatedAt") VALUES
          ('migration-teacher','Legacy teacher','legacy-teacher@invalid.test','TEACHER','migration-institute',now()),
          ('migration-student','Legacy student','legacy-student@invalid.test','STUDENT','migration-institute',now());
        INSERT INTO "group"(id,name,"instituteId","teacherId","updatedAt") VALUES ('migration-group','Legacy','migration-institute','migration-teacher',now());
        INSERT INTO class_performance(id,"instituteId","groupId","classDate","maximumMark","createdById","updatedAt")
          VALUES ('migration-sheet','migration-institute','migration-group','2026-10-24',10,'migration-teacher',now());
        INSERT INTO class_performance_entry(id,"instituteId","classPerformanceId","studentId",mark,status,"updatedAt")
          VALUES ('migration-entry','migration-institute','migration-sheet','migration-student',8.5,'PRESENT',now());`);
    }
    if (dir === "20261107010000_homework_direct_photo_uploads") {
      await isolated.query(`
        INSERT INTO homework_schedule(id,"instituteId","createdById",mode,"targetType","groupId",title,"startDate","manualOpensAt","manualDueAt","maxScore","timeLimitMinutes","updatedAt") VALUES ('upload-migration-schedule','migration-institute','migration-teacher','MANUAL_SPECIFIC','GROUP','migration-group','Historical homework','2026-01-01','2026-01-01','2026-01-02',10,30,now());
        INSERT INTO homework_occurrence(id,"instituteId","scheduleId","opensAt","dueAt","maxScoreSnapshot","timeLimitMinutesSnapshot","showTimerSnapshot","allowSamePageAgainSnapshot","expectationsMaterializedAt","updatedAt") VALUES ('upload-migration-occurrence','migration-institute','upload-migration-schedule','2026-01-01','2026-01-02',10,30,true,false,now(),now());
        INSERT INTO homework_expectation(id,"instituteId","occurrenceId","studentId","academicLevelNameSnapshot") VALUES ('upload-migration-expectation','migration-institute','upload-migration-occurrence','migration-student','Historical level');
        INSERT INTO homework_submission(id,"expectationId","attemptNumber","pageNumber","firstPhotoKey","finalPhotoKey",status,score,"startedAt","submittedAt","completionSeconds","updatedAt") VALUES ('upload-migration-submission','upload-migration-expectation',1,'49','blob:homework/legacy-first.jpg','blob:homework/legacy-final.jpg','APPROVED',8.5,'2026-01-01T01:00:00Z','2026-01-01T01:04:32Z',272,now());
      `);
      homeworkBefore = await homeworkFingerprint();
    }
    if (dir === "20261108010000_multi_teacher_groups") {
      await isolated.query(`
        INSERT INTO homework_schedule(id,"instituteId","createdById",mode,"targetType","studentId",title,"startDate","manualOpensAt","manualDueAt","maxScore","timeLimitMinutes","updatedAt") VALUES
        ('assignment-migration-individual','migration-institute','migration-teacher','MANUAL_SPECIFIC','STUDENT','migration-student','Original group audit','2026-01-01','2026-01-01','2026-01-02',10,30,now()),
        ('assignment-migration-unmapped','migration-institute','migration-teacher','MANUAL_SPECIFIC','STUDENT','migration-student','Unverifiable original group','2026-01-01','2026-01-01','2026-01-02',10,30,now());
        INSERT INTO audit_log(id,"instituteId","actorUserId","actorRole",action,"targetType","targetId",summary,metadata)
        VALUES ('assignment-migration-audit','migration-institute','migration-teacher','TEACHER','HOMEWORK_SCHEDULE_CREATED','HomeworkSchedule','assignment-migration-individual','Historical creation','{"groupId":"migration-group"}');
      `);
    }
    await isolated.query(
      readFileSync(`prisma/migrations/${dir}/migration.sql`, "utf8"),
    );
  }
  if (homeworkBefore !== await homeworkFingerprint()) throw new Error("Migration changed historical homework data.");
  console.log("Additive upload migration preserved historical submission fingerprint.");
} finally {
  await isolated.end();
}
console.log(`Isolated PostgreSQL database: ${name} (retained for inspection)`);
const test = spawnSync(
  process.execPath,
  ["node_modules/vitest/vitest.mjs", "run", suite],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      CLASS_PERFORMANCE_TEST_DATABASE_URL: isolatedUrl.toString(),
    },
  },
);
const after = await fingerprint();
console.log(
  "Source database read-only integrity:",
  JSON.stringify({
    before,
    after,
    unchanged: JSON.stringify(before) === JSON.stringify(after),
  }),
);
process.exitCode =
  test.status || (JSON.stringify(before) === JSON.stringify(after) ? 0 : 1);
