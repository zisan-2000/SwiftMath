// Production-mode HTTP acceptance using only a newly created local database.
// No browser automation, production resources, seed, or source-database writes.
import "dotenv/config";
import { Client } from "pg";
import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { spawn } from "node:child_process";
import {
  createWriteStream,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { resolve } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { createServer } from "node:net";

const root = process.cwd(),
  app = resolve(process.argv[2] || root);
if (
  app !== root &&
  !app.startsWith(resolve(root, ".data") + "\\") &&
  !app.startsWith(resolve(root, ".data") + "/")
)
  throw Error("Use this checkout or a workspace .data build only.");
const source = new URL(process.env.DATABASE_URL);
if (!["localhost", "127.0.0.1", "[::1]"].includes(source.hostname))
  throw Error(
    "A local PostgreSQL source is required; production databases are refused.",
  );
const runDir = resolve(root, ".data", `flash-http-${Date.now()}`);
mkdirSync(runDir, { recursive: true });
const sourceDb = new Client({ connectionString: source.toString() });
await sourceDb.connect();
async function fingerprint() {
  await sourceDb.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  try {
    const tables = (
      await sourceDb.query(
        "SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename",
      )
    ).rows.map((r) => r.tablename);
    const result = [];
    for (const table of tables) {
      const quoted = '"' + table.replaceAll('"', '""') + '"';
      const r = await sourceDb.query(
        `SELECT count(*)::text count, md5(coalesce(string_agg(row_to_json(t)::text, '' ORDER BY row_to_json(t)::text), '')) hash FROM ${quoted} t`,
      );
      result.push({ table, ...r.rows[0] });
    }
    await sourceDb.query("COMMIT");
    return result;
  } catch (e) {
    await sourceDb.query("ROLLBACK");
    throw e;
  }
}
const before = await fingerprint(),
  name = `swiftmath_flash_http_${Date.now()}`,
  adminUrl = new URL(source);
adminUrl.pathname = "/postgres";
const adminDb = new Client({ connectionString: adminUrl.toString() });
await adminDb.connect();
await adminDb.query(`CREATE DATABASE "${name}"`);
await adminDb.end();
const isolated = new URL(source);
isolated.pathname = `/${name}`;
const db = new Client({ connectionString: isolated.toString() });
await db.connect();
let child;
const checks = [];
function check(name, ok, evidence) {
  checks.push({
    name,
    status: ok ? "PASS" : "FAIL",
    ...(evidence ? { evidence } : {}),
  });
  if (!ok) throw Error(`Check failed: ${name}`);
  console.log(`PASS ${name}`);
}
try {
  for (const dir of readdirSync("prisma/migrations").sort()) {
    if (dir !== "migration_lock.toml")
      await db.query(
        readFileSync(`prisma/migrations/${dir}/migration.sql`, "utf8"),
      );
  }
  const institute = randomUUID(),
    foreignInstitute = randomUUID(),
    group = randomUUID();
  await db.query(
    "INSERT INTO institute(id,slug,name,\"updatedAt\") VALUES ($1,$1,'Flash HTTP Lab',now()),($2,$2,'Other Lab',now())",
    [institute, foreignInstitute],
  );
  const ids = {
    admin: randomUUID(),
    teacher: randomUUID(),
    student: randomUUID(),
    outsider: randomUUID(),
    foreign: randomUUID(),
  };
  const password = `Synthetic-${randomUUID()}!`;
  const hash = await hashPassword(password);
  for (const [key, id] of Object.entries(ids)) {
    await db.query(
      'INSERT INTO "user"(id,name,email,"emailVerified",role,"instituteId","updatedAt") VALUES($1,$2,$3,true,$4::"Role",$5,now())',
      [
        id,
        `Flash ${key}`,
        `${key}@flash-http.invalid`,
        key === "admin" ? "ADMIN" : key === "student" ? "STUDENT" : "TEACHER",
        key === "foreign" ? foreignInstitute : institute,
      ],
    );
    await db.query(
      'INSERT INTO account(id,"accountId","providerId","userId",password,"updatedAt") VALUES($1,$2,\'credential\',$2,$3,now())',
      [randomUUID(), id, hash],
    );
  }
  await db.query(
    'INSERT INTO "group"(id,name,"instituteId","updatedAt") VALUES($1,\'Flash HTTP Group\',$2,now())',
    [group, institute],
  );
  await db.query(
    'INSERT INTO teacher_group_assignment("groupId","teacherId","instituteId") VALUES($1,$2,$3)',
    [group, ids.teacher, institute],
  );
  await db.query('UPDATE "user" SET "groupId"=$1 WHERE id=$2', [
    group,
    ids.student,
  ]);
  const port = await new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const assigned = probe.address().port;
      probe.close(() => resolve(assigned));
    });
  });
  const base = `http://127.0.0.1:${port}`,
    log = createWriteStream(resolve(runDir, "server.log"));
  async function launch(enabled) {
    child = spawn(
      process.execPath,
      [
        resolve(root, "node_modules/next/dist/bin/next"),
        "start",
        "--hostname",
        "127.0.0.1",
        "--port",
        String(port),
      ],
      {
        cwd: app,
        env: {
          PATH: process.env.PATH,
          SystemRoot: process.env.SystemRoot,
          TEMP: process.env.TEMP,
          TMP: process.env.TMP,
          USERPROFILE: process.env.USERPROFILE,
          NODE_ENV: "production",
          DATABASE_URL: isolated.toString(),
          BETTER_AUTH_SECRET:
            "flash-http-synthetic-secret-at-least-32-characters",
          BETTER_AUTH_URL: base,
          NEXT_PUBLIC_APP_URL: base,
          FLASH_ANZAN_ENABLED: String(enabled),
          NEXT_TELEMETRY_DISABLED: "1",
        },
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    child.stdout.pipe(log);
    child.stderr.pipe(log);
    for (let n = 0; n < 90; n++) {
      try {
        if ((await fetch(base + "/login")).ok) break;
      } catch {}
      await wait(1000);
      if (n === 89) throw Error("Production server did not start.");
    }
  }
  await launch(true);
  const manifest = JSON.parse(
    readFileSync(
      resolve(app, ".next/server/server-reference-manifest.json"),
      "utf8",
    ),
  );
  const actionIds = Object.fromEntries(
    Object.entries(manifest.node)
      .filter(([, v]) => v.filename?.endsWith("app/flash-anzan/actions.ts"))
      .map(([id, v]) => [v.exportedName, id]),
  );
  async function login(role) {
    const r = await fetch(base + "/api/auth/sign-in/email", {
      method: "POST",
      headers: { Origin: base, "Content-Type": "application/json" },
      body: JSON.stringify({ email: `${role}@flash-http.invalid`, password }),
    });
    check(`Sign in ${role}`, r.ok);
    await r.arrayBuffer();
    return r.headers
      .getSetCookie()
      .map((s) => s.split(";")[0])
      .join("; ");
  }
  async function page(route, cookie) {
    const r = await fetch(base + route, {
      headers: cookie ? { Cookie: cookie } : {},
      redirect: "manual",
    });
    return {
      status: r.status,
      location: r.headers.get("location"),
      text: await r.text(),
    };
  }
  async function action(role, cookie, name, args) {
    const r = await fetch(`${base}/${role}/flash-anzan`, {
      method: "POST",
      headers: {
        Cookie: cookie,
        Origin: base,
        "Content-Type": "text/plain;charset=UTF-8",
        Accept: "text/x-component",
        "Next-Action": actionIds[name],
      },
      body: JSON.stringify(args),
    });
    const body = await r.text();
    const line = body
      .split("\n")
      .map((s) => s.replace(/^[0-9a-f]+:/, ""))
      .find((s) => name === "flashSequenceAction" ? s.startsWith('{"status":') : s.startsWith('{"ok":'));
    if (!line)
      throw Error(`Action ${name} returned ${r.status} without a result`);
    return JSON.parse(line);
  }
  const teacher = await login("teacher");
  await wait(11000);
  const student = await login("student");
  await wait(11000);
  const outsider = await login("outsider");
  await wait(11000);
  const foreign = await login("foreign");
  const teacherWorkspace = await page("/teacher/flash-anzan", teacher);
  check("Teacher workspace loads", teacherWorkspace.status === 200 &&
    teacherWorkspace.text.includes("Mental arithmetic studio") && teacherWorkspace.text.includes("Question library"));
  const rule = {
    name: "Flash 1",
    orderIndex: 1,
    isActive: true,
    minAccuracy: 80,
    requiredPasses: 2,
    consecutive: true,
    minQuestions: 2,
    maxIntervalMs: 2000,
    requiresApproval: false,
  };
  const level = await action("teacher", teacher, "levelAction", [rule]);
  check("Create independent level", level.ok);
  const next = await action("teacher", teacher, "levelAction", [
    { ...rule, name: "Flash 2", orderIndex: 2 },
  ]);
  check("Create next independent level", next.ok);
  const config = {
    name: "Daily Flash Practice",
    numberIntervalMs: 1600,
    answerDurationMs: 2000,
    questionGapMs: 0,
    answerMode: "END",
    soundEnabled: true,
    questions: [{ terms: [4, -2, 7, -1] }, { terms: [5, -3, 7, -2] }],
  };
  const set = await action("teacher", teacher, "saveSetAction", [
    config,
    { publish: true },
  ]);
  check("Publish +8 / +7 set through authenticated Server Action", set.ok);
  check(
    "Presentation loads and creates no attempt",
    (
      await page(`/teacher/flash-anzan/sets/${set.value.id}/play`, teacher)
    ).text.includes("Classroom presentation"),
  );
  check(
    "Presentation has no student attempts",
    Number(
      (await db.query("SELECT count(*) FROM flash_anzan_attempt")).rows[0]
        .count,
    ) === 0,
  );
  const target = {
    requestId: randomUUID(),
    setId: set.value.id,
    levelId: level.value,
    groupId: group,
    opensAt: new Date(Date.now() - 60000).toISOString(),
    attemptLimit: 3,
  };
  check(
    "Unassigned teacher cannot assign",
    !(await action("teacher", outsider, "assignAction", [target])).ok,
  );
  check(
    "Foreign institute cannot assign",
    !(await action("teacher", foreign, "assignAction", [target])).ok,
  );
  const assignment = await action("teacher", teacher, "assignAction", [target]);
  check("Group assignment succeeds", assignment.ok);
  const recipient = (
    await db.query(
      'SELECT id FROM flash_anzan_recipient WHERE "assignmentId"=$1',
      [assignment.value],
    )
  ).rows[0].id;
  const studentPage = await page("/student/flash-anzan", student);
  check(
    "Student sees assigned set",
    studentPage.text.includes("Daily Flash Practice"),
  );
  check("Preparation advertises the effective delivery gap", studentPage.text.includes("1s between questions"));
  check(
    "Student workspace does not contain answer keys",
    !studentPage.text.includes('"correctAnswer"'),
  );
  const preparePath = `/student/flash-anzan/prepare/${recipient}`;
  const preparation = await page(preparePath, student);
  check("Student can prepare without receiving sequences or answer keys",
    preparation.status === 200 && preparation.text.includes("Start practice") &&
    !preparation.text.includes('"terms"') && !preparation.text.includes('"correctAnswer"'));
  const foreignPreparation = await page(preparePath, foreign);
  check("Foreign student cannot prepare another student's attempt", !foreignPreparation.text.includes("Start practice"));
  check("Loading preparation does not consume an attempt", !(await db.query(
    'SELECT 1 FROM flash_anzan_attempt WHERE "recipientId"=$1', [recipient],
  )).rowCount);
  for (let attemptNumber = 1; attemptNumber <= 2; attemptNumber++) {
    const start = await action("student", student, "startFlashAction", [
      recipient,
    ]);
    check(`Start attempt ${attemptNumber}`, start.ok);
    const id = start.value.id;
    const initial = start.value.initial;
    check("Fresh Start returns the first sequence and no answer keys", initial?.id === id &&
      initial.question?.position === 0 && JSON.stringify(initial.question.terms) === JSON.stringify(config.questions[0].terms) &&
      JSON.stringify(initial).match(/"terms":/g)?.length === 1 && !JSON.stringify(initial).includes('"correctAnswer"'));
    const state = await action("student", student, "flashStateAction", [id]);
    check(
      "No correct answer keys while active",
      state.ok &&
        state.value.answers.every((a) => a.correctAnswer === undefined),
    );
    const fresh = await action("student", student, "startFlashAction", [
      recipient,
    ]);
    check(
      "Duplicate Start reuses attempt without replay permit",
      fresh.ok && fresh.value.id === id && fresh.value.fresh === false,
    );
    if (attemptNumber === 1) {
      const [first, second] = state.value.windows;
      check("Graded timing adds a gap only between rounds", second.start === first.answerEnd + 1000 && second.end === second.answerEnd);
      const persisted = (await db.query(
        'SELECT "ruleSnapshot"->>\'minimumDeliveryGapMs\' AS gap, extract(epoch from "expiresAt" - "startedAt")::float8 * 1000 AS duration FROM flash_anzan_attempt WHERE id=$1',
        [id],
      )).rows[0];
      check("Effective minimum gap and deadline are persisted", persisted.gap === "1000" && persisted.duration === second.end);
      const early = await action("student", student, "flashSequenceAction", [id, 1]);
      check("Upcoming Flash sequence is private before its release", early.status === "early" && !("sequence" in early));
    }
    for (const window of state.value.windows) {
      const displayAt = state.value.startedAt + window.start;
      if (displayAt > Date.now()) await wait(displayAt - Date.now());
      const prompt = window.position === 0 ? state : await action("student", student, "flashStateAction", [id]);
      const token = prompt.value?.question?.playbackToken;
      check(
        `Attempt ${attemptNumber} question ${window.position + 1} has a playback token`,
        prompt.value?.question?.position === window.position && /^[0-9a-f]{64}$/.test(token ?? ""),
      );
      const delay =
        state.value.startedAt + window.answerStart + 150 - Date.now();
      if (delay > 0) await wait(delay);
      const answer = await action("student", student, "flashStateAction", [
        id,
        { position: window.position, answer: [8, 7][window.position] },
        { position: window.position, token },
      ]);
      check(
        `Attempt ${attemptNumber} question ${window.position + 1} locks`,
        answer.ok && answer.value.playbackAcknowledged === window.position,
      );
      if (attemptNumber === 1 && window.position === 0) {
        const afterLock = await action("student", student, "flashSequenceAction", [id, 1]);
        check("Early answer lock does not release the next sequence", afterLock.status === "early" && answer.value?.question?.position === 0);
        const release = state.value.startedAt + window.answerEnd + 80;
        if (release > Date.now()) await wait(release - Date.now());
        const ready = await action("student", student, "flashSequenceAction", [id, 1]);
        check(
          "Upcoming Flash sequence returns only the authorized terms",
          ready.status === "ready" && ready.sequence.position === 1 &&
            JSON.stringify(ready.sequence.terms) === JSON.stringify(config.questions[1].terms) &&
            !("correctAnswer" in ready.sequence),
        );
        const duringDelivery = await action("student", student, "flashStateAction", [id]);
        check("State and direct read agree after answer close", duringDelivery.value?.question?.position === 1 &&
          JSON.stringify(duringDelivery.value.question.terms) === JSON.stringify(ready.sequence?.terms));
        const rejected = await action("student", foreign, "flashSequenceAction", [id, 1]);
        check("Foreign user cannot preload Flash sequence", rejected.status === "unavailable" && !("sequence" in rejected));
      }
    }
    const delay =
      state.value.startedAt + state.value.windows.at(-1).end + 150 - Date.now();
    if (delay > 0) await wait(delay);
    const result = await action("student", student, "flashStateAction", [id]);
    check(
      `Attempt ${attemptNumber} saved 100%`,
      result.ok &&
        result.value.status === "COMPLETED" &&
        result.value.accuracy === 100 &&
        result.value.answers[0].correctAnswer === 8 &&
        result.value.answers[1].correctAnswer === 7,
    );
    if (attemptNumber === 1) {
      const finished = await action("student", student, "flashSequenceAction", [id, 1]);
      check("Terminal attempt cannot reopen a playback sequence", finished.status === "unavailable");
    }
    check(
      "Student result page loads",
      (await page(`/student/flash-anzan/${id}`, student)).text.includes(
        "Saved result",
      ),
    );
    const denied = await page(`/student/flash-anzan/${id}`, foreign);
    check(
      "Foreign user cannot access student result",
      denied.location === "/dashboard" || denied.text.includes("/dashboard"),
    );
  }
  check(
    "Only Flash level advances",
    (
      await db.query(
        'SELECT "levelId" FROM flash_anzan_progress WHERE "studentId"=$1',
        [ids.student],
      )
    ).rows[0].levelId === next.value,
  );
  check(
    "Academic and practice fields untouched",
    (
      await db.query(
        'SELECT "currentLevelId","academicLevelId" FROM "user" WHERE id=$1',
        [ids.student],
      )
    ).rows.every(
      (r) => r.currentLevelId === null && r.academicLevelId === null,
    ),
  );
  check(
    "Exactly one promotion",
    Number(
      (await db.query("SELECT count(*) FROM flash_anzan_promotion")).rows[0]
        .count,
    ) === 1,
  );
  check(
    "Teacher sees saved result",
    (await page("/teacher/flash-anzan", teacher)).text.includes("100%"),
  );
  check(
    "Anonymous Flash route redirects",
    [307, 303].includes((await page("/student/flash-anzan")).status),
  );
  for (const route of [
    "/teacher",
    "/teacher/groups",
    "/teacher/homework",
    "/teacher/exams",
    "/teacher/reports",
  ]) {
    const r = await page(route, teacher);
    check(
      `Existing ${route} loads`,
      r.status === 200 && !r.text.includes('"digest"'),
    );
  }
  for (const route of [
    "/student",
    "/student/practice",
    "/student/homework",
    "/student/ranking",
  ]) {
    const r = await page(route, student);
    check(
      `Existing ${route} loads`,
      r.status === 200 && !r.text.includes('"digest"'),
    );
  }
  await stop();
  await launch(false);
  const disabledPage = await page("/student/flash-anzan", student);
  const notFoundDigest =
    disabledPage.text.includes("NEXT_HTTP_ERROR_FALLBACK;404") ||
    disabledPage.text.includes("NEXT_NOT_FOUND");
  // Next 16 documents HTTP 200 for a streamed notFound response. Require the
  // actual 404 boundary/digest and absence of Flash content, not status alone.
  check(
    "Flag off blocks Flash routes",
    (disabledPage.status === 404 || notFoundDigest) &&
      disabledPage.text.includes("Page not found") &&
      !disabledPage.text.includes("Ready for your next flash?"),
    { httpStatus: disabledPage.status, notFoundDigest },
  );
  check(
    "Flag off hides Flash dashboard entry",
    !(await page("/teacher", teacher)).text.includes(
      'href="/teacher/flash-anzan"',
    ),
  );
  check(
    "Flag off blocks Flash Server Actions",
    !(
      await action("teacher", teacher, "levelAction", [
        { ...rule, name: "Denied", orderIndex: 3 },
      ])
    ).ok,
  );
} catch (error) {
  if (!checks.some((c) => c.status === "FAIL"))
    checks.push({
      name:
        error instanceof Error
          ? error.message
          : "HTTP verification interrupted",
      status: "FAIL",
    });
  process.exitCode = 1;
} finally {
  await stop();
  const after = await fingerprint();
  const unchanged = JSON.stringify(before) === JSON.stringify(after);
  checks.push({
    name: "All source database tables unchanged",
    status: unchanged ? "PASS" : "FAIL",
  });
  writeFileSync(
    resolve(runDir, "results.json"),
    JSON.stringify(
      {
        database: name,
        checks,
        sourceIntegrity: { before, after, unchanged },
        browserVisualQA: "NOT RUN — HTTP acceptance only",
      },
      null,
      2,
    ),
  );
  console.log(
    JSON.stringify({
      checks: checks.length,
      passed: checks.filter((c) => c.status === "PASS").length,
      failed: checks.filter((c) => c.status === "FAIL").length,
      sourceUnchanged: unchanged,
      results: resolve(runDir, "results.json"),
    }),
  );
  await db.end();
  await sourceDb.end();
  if (!unchanged || checks.some((c) => c.status === "FAIL"))
    process.exitCode = 1;
}

async function stop() {
  const running = child;
  if (!running || running.exitCode !== null) return;
  await new Promise((resolve) => {
    running.once("exit", resolve);
    running.kill();
  });
  child = undefined;
}
