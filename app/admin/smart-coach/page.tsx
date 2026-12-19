import { coachActivity } from "@/server/coach-activity";
import Link from "next/link";
import { redirect } from "next/navigation";
import { loadAdminPageContext } from "@/server/admin-page";
import { prisma } from "@/lib/prisma";
import { PERMISSIONS } from "@/lib/permissions";
import { can } from "@/server/permissions";
import { AdminPageShell } from "@/components/admin/admin-page-shell";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { policy } from "@/lib/smart-coach/progress";
import { release, starter } from "@/lib/smart-coach/lessons";
import { configure } from "./actions";
import { PassControl } from "./pass-control";
export default async function Settings({
  searchParams,
}: {
  searchParams: Promise<{ state?: string }>;
}) {
  const { admin, institute } = await loadAdminPageContext();
  if (!(await can(admin, PERMISSIONS.INSTITUTE_SETTINGS))) redirect("/403");
  const row = await prisma.institute.findUniqueOrThrow({
    where: { id: admin.instituteId },
    select: { coachPolicy: true },
  });
  const p = policy(row.coachPolicy);
  const needsReview =
    !!row.coachPolicy &&
    (row.coachPolicy as { enabled?: boolean }).enabled &&
    !p.enabled;
  const allowed = await can(admin, PERMISSIONS.CURRICULUM_PUBLISH);
  const state = (await searchParams).state;
  const activity =
    p.enabled && (await can(admin, PERMISSIONS.ANALYTICS_VIEW))
      ? await coachActivity(admin.instituteId)
      : null;
  const students =
    p.enabled && p.guardian
      ? await prisma.user.findMany({
          where: {
            instituteId: admin.instituteId,
            isActive: true,
            role: "STUDENT",
          },
          orderBy: { name: "asc" },
          select: { id: true, name: true, email: true },
        })
      : [];
  return (
    <AdminPageShell
      user={admin}
      institute={institute}
      title="Smart Abacus Coach"
      subtitle="Institute settings · Foundation course"
    >
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Learning policy</CardTitle>
          </CardHeader>
          <CardContent>
            {state && (
              <p role="status">
                {state === "saved"
                  ? "Policy saved."
                  : "Check thresholds and confirm teaching approval."}
              </p>
            )}
            {needsReview && (
              <p role="alert">
                Course version or configuration changed. Learning is paused
                until the current methods are reviewed.
              </p>
            )}
            <form action={configure}>
              <input
                type="hidden"
                name="reviewed"
                value={release(starter.length)}
              />
              <label className="mb-4 block">
                Suggested daily practice
                <select
                  disabled={!allowed}
                  name="minutes"
                  defaultValue={p.minutes ?? 5}
                  className="ml-2 rounded-lg border bg-background p-2"
                >
                  <option value="5">5 minutes</option>
                  <option value="10">10 minutes with revision</option>
                </select>
              </label>
              <fieldset className="grid gap-4" disabled={!allowed}>
                {(
                  [
                    ["enabled", "Enable Smart Coach"],
                    ["teacher", "Allow teacher guidance and assignments"],
                    ["guardian", "Allow Guardian Learning Passport"],
                    ["voice", "Bengali text with optional local Bengali voice"],
                    ["rewards", "Show Coach stars and XP"],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key}>
                    <input type="checkbox" name={key} defaultChecked={p[key]} />{" "}
                    {label}
                  </label>
                ))}
                <label>
                  Last available lesson
                  <select
                    name="count"
                    className="block w-full rounded-lg border bg-background p-2"
                    defaultValue={p.count}
                  >
                    {starter.map((l, i) => (
                      <option key={l.id} value={i + 1}>
                        {i + 1} · {l.title} (v{l.version})
                      </option>
                    ))}
                  </select>
                </label>
                {(
                  [
                    ["required", "Independent successes to progress", 1, 2],
                    ["days", "Distinct successful days for mastery", 2, 5],
                    ["accuracy", "Minimum independent accuracy (%)", 70, 100],
                  ] as const
                ).map(([key, label, min, max]) => (
                  <label
                    key={key}
                    className="flex flex-wrap items-center justify-between gap-2"
                  >
                    {label}
                    <input
                      className="w-20 rounded-lg border p-2"
                      type="number"
                      required
                      min={min}
                      max={max}
                      name={key}
                      defaultValue={p[key]}
                    />
                  </label>
                ))}
                <details>
                  <summary className="cursor-pointer">
                    Review beginner methods
                  </summary>
                  {starter.map((l) => (
                    <p key={l.id} className="mt-2" lang="bn">
                      <strong>
                        {l.title} · v{l.version}
                      </strong>{" "}
                      · {l.rule}
                      <br />
                      {l.home}
                      <br />
                      {l.tasks
                        .map((q) => q.prompt + " (" + q.steps.join(" → ") + ")")
                        .join(" · ")}
                    </p>
                  ))}
                </details>
                <p className="text-sm">
                  Only the starter sequence is available. Complements, carry,
                  borrow, mixed operations and mental visualization require
                  separate curriculum review. Coach evidence never changes
                  examination or Flash Anzan eligibility.
                </p>
                <label>
                  <input name="approved" type="checkbox" /> Our teachers approve
                  the selected 1:4 Soroban lessons, direct methods and Bengali
                  guidance.
                </label>
                <p className="text-sm">
                  Thresholds recalculate readiness from retained evidence.
                  Disabling Coach or reporting revokes all guardian codes and
                  sessions.
                </p>
                <Button type="submit">Save policy</Button>
              </fieldset>
            </form>
          </CardContent>
        </Card>
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>Guardian access</CardTitle>
          </CardHeader>
          <CardContent>
            {p.enabled && p.guardian ? (
              <PassControl students={students} />
            ) : (
              <p>Enable Coach and guardian reporting to issue access.</p>
            )}
            <Link
              className="mt-6 block underline"
              href="/coach-demo"
              prefetch={false}
            >
              Open admission demo
            </Link>
            {activity && (
              <details className="mt-6 leading-relaxed">
                <summary className="cursor-pointer">
                  Institute learning activity
                </summary>
                <p>Since first use · all course versions</p>
                <p>
                  Learners who started {activity.started} · finished their first
                  session {activity.first}
                </p>
                <p>
                  Completed a lesson within seven days of starting{" "}
                  {activity.firstWeek} · after seven days {activity.returning}
                </p>
                <p>Completed within 24 hours of starting {activity.dayOne}</p>
                <p>
                  Fourth-week activity ·{" "}
                  {activity.eligible28
                    ? activity.active28 +
                      " of " +
                      activity.eligible28 +
                      " learners with 28 days of follow-up"
                    : "Awaiting 28 days of follow-up"}
                </p>
                <p>At least one independent success {activity.independent}</p>
                <p>
                  Teachers on current guidance records {activity.teachers} ·
                  active redeemed passports {activity.passports}
                </p>
              </details>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminPageShell>
  );
}
