import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { StudentPageShell } from "@/components/student/student-page-shell";
import { PracticeFocusShell } from "@/components/student/practice-focus-shell";
import { StudentNumberRail } from "@/components/student/student-illustrations";
import { formatDhakaDateTime } from "@/lib/homework-schedule";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/session";
import { Role } from "@/lib/generated/prisma/enums";
import {
  PERMISSIONS,
  FLASH_STAFF_PERMISSIONS,
  type Permission,
} from "@/lib/permissions";
import { can } from "@/server/permissions";
import { loadInstituteBranding } from "@/server/institute-branding";
import { requireFlashEnabled } from "@/server/flash-anzan-flag";
import {
  flashWorkspace,
  getFlashSet,
  studentFlashState,
  studentFlashWorkspace,
} from "@/server/flash-anzan";
import { validateFlashSet, FlashError } from "@/lib/flash-anzan";
import { FlashStudio } from "./flash-studio";
import { FlashPresentation } from "./flash-presentation";
import {
  FlashAssignForm,
  FlashAssignmentButtons,
  FlashLevelForm,
  FlashPromotionButton,
} from "./flash-workspace-controls";
import { FlashStudentPlayer, StartFlashButton } from "./flash-student-player";

async function context(
  role: Role,
  permission?: Permission | readonly Permission[],
) {
  requireFlashEnabled();
  const user = await requireRole(role);
  if (
    permission &&
    !(
      await Promise.all(
        (typeof permission === "string" ? [permission] : permission).map((p) =>
          can(user, p),
        ),
      )
    ).some(Boolean)
  )
    redirect("/403");
  const institute = await loadInstituteBranding(user.instituteId);
  return { user, institute };
}
async function Frame({
  role,
  children,
  title = "Flash Anzan",
}: {
  role: Role;
  children: ReactNode;
  title?: string;
}) {
  const { user, institute } = await context(role);
  return (
    <AppShell
      user={user}
      instituteName={institute?.name ?? "Institute"}
      instituteLogoUrl={institute?.logoUrl}
      title={title}
      subtitle="A separate path for mental arithmetic. Academic and practice levels stay independent."
    >
      {children}
    </AppShell>
  );
}
export async function FlashTeacherPage({ role }: { role: Role }) {
  const { user } = await context(role, FLASH_STAFF_PERMISSIONS),
    base = `/${role.toLowerCase()}/flash-anzan`;
  const [workspace, manage, assign, present, levels, report] =
    await Promise.all([
      flashWorkspace(user),
      can(user, PERMISSIONS.FLASH_MANAGE),
      can(user, PERMISSIONS.FLASH_ASSIGN),
      can(user, PERMISSIONS.FLASH_PRESENT),
      can(user, PERMISSIONS.FLASH_LEVEL_MANAGE),
      can(user, PERMISSIONS.FLASH_REPORT),
    ]);
  return (
    <Frame role={role}>
      <div className="flash-workspace space-y-8">
        <section className="flash-banner">
          <p className="flash-eyebrow">See. Remember. Calculate.</p>
          <h2 className="text-3xl font-semibold tracking-tight">
            Small flashes. Stronger focus.
          </h2>
          <p className="max-w-xl text-sm text-muted-foreground">
            Build a sequence, tune the pace and assign a challenge. Every result
            belongs to its own Flash Anzan journey.
          </p>
          {manage && (
            <Button asChild>
              <Link href={`${base}/sets/new`}>+ Create question set</Link>
            </Button>
          )}
        </section>
        {(manage || assign || present) && (
          <section aria-label="Question sets" className="space-y-3">
            <h2 className="text-xl font-semibold">Question library</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {workspace.sets.map((set) => (
                <article className="flash-panel space-y-3" key={set.id}>
                  <p className="flash-eyebrow">
                    {set.status} · v{set.revision}
                  </p>
                  <h3 className="font-semibold">{set.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    {set._count.questions} questions ·{" "}
                    {set.numberIntervalMs / 1000}s / number
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {manage && (
                      <Button asChild variant="outline" size="sm">
                        <Link href={`${base}/sets/${set.id}`}>Edit studio</Link>
                      </Button>
                    )}
                    {present && (
                      <Button asChild size="sm">
                        <Link href={`${base}/sets/${set.id}/play`}>
                          Present
                        </Link>
                      </Button>
                    )}
                  </div>
                </article>
              ))}
            </div>
            {!workspace.sets.length && (
              <p className="text-sm text-muted-foreground">
                No sets yet. Create your first set, or configure a Flash level
                below.
              </p>
            )}
          </section>
        )}
        {assign && (
          <FlashAssignForm
            sets={workspace.sets.filter((s) => s.status === "PUBLISHED")}
            levels={workspace.levels.filter((l) => l.isActive)}
            groups={workspace.groups}
          />
        )}
        {(report || assign) && (
          <section className="space-y-4">
            <h2 className="text-xl font-semibold">
              {report ? "Assignments & saved results" : "Assignments"}
            </h2>
            {!workspace.assignments.length && (
              <p className="text-sm text-muted-foreground">
                Assignments will appear here with each student’s attempts.
              </p>
            )}
            {workspace.assignments.map((a) => (
              <article className="flash-panel space-y-4" key={a.id}>
                <div className="flex flex-wrap justify-between gap-2">
                  <div>
                    <h3 className="font-semibold">
                      {(a.snapshot as { name?: string }).name} ·{" "}
                      {a.originGroup.name}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {a.level.name} · {a.targetType} · {a.status} ·{" "}
                      {a.recipients.length} recipients
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Available {a.opensAt.toISOString()}{" "}
                      {a.dueAt ? `→ ${a.dueAt.toISOString()}` : "· No due time"}
                    </p>
                  </div>
                  {assign && a.status === "ACTIVE" && (
                    <FlashAssignmentButtons id={a.id} />
                  )}
                </div>
                {report && (
                  <div className="space-y-3">
                    {a.recipients.map((r) => (
                      <details className="rounded-xl border p-3" key={r.id}>
                        <summary className="cursor-pointer text-sm font-medium">
                          {r.student.name} ·{" "}
                          {r.attempts.length
                            ? `${r.attempts.length} attempt(s) · latest ${r.attempts[0].accuracy.toFixed(0)}% · ${r.attempts[0].status}`
                            : "Not started"}
                        </summary>
                        <div className="mt-3 space-y-4">
                          {r.attempts.map((t) => (
                            <div className="text-sm" key={t.id}>
                              <p>
                                Attempt {t.attemptNumber} · {t.status} ·{" "}
                                {t.accuracy.toFixed(0)}% ·{" "}
                                {t.qualified ? "Qualifying" : "Not qualifying"}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {t.startedAt.toISOString()} →{" "}
                                {t.completedAt?.toISOString() ?? "In progress"}
                              </p>
                              {t.status !== "IN_PROGRESS" && (
                                <ol className="mt-2 space-y-1">
                                  {t.answers.map((answer) => (
                                    <li key={answer.id}>
                                      {answer.position + 1}. Student:{" "}
                                      {answer.studentAnswer ?? "Blank"} ·
                                      Correct: {answer.correctAnswer}{" "}
                                      {answer.isCorrect ? "✓" : "✗"}
                                    </li>
                                  ))}
                                </ol>
                              )}
                            </div>
                          ))}
                        </div>
                      </details>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </section>
        )}
        {levels && (
          <section className="space-y-4">
            <h2 className="text-xl font-semibold">Independent Flash levels</h2>
            <p className="text-sm text-muted-foreground">
              Students begin at the first active level. Passing the current
              level unlocks the next active level in order. Rule changes apply
              to new attempts; qualifying history is retained.
            </p>
            {workspace.promotions.map((p) => (
              <div
                key={p.id}
                className="flash-panel flex flex-wrap items-center justify-between gap-3"
              >
                <p>
                  {p.attempt.recipient.student.name}: {p.fromName} →{" "}
                  {p.toName ?? "All levels completed"}
                </p>
                <FlashPromotionButton id={p.id} />
              </div>
            ))}
            {workspace.levels.map((l) => (
              <details key={l.id}>
                <summary className="cursor-pointer rounded-xl border p-4">
                  {l.orderIndex}. {l.name} · {l.minAccuracy}% ·{" "}
                  {l.requiredPasses} passes {l.isActive ? "" : "· Inactive"}
                </summary>
                <div className="mt-3">
                  <FlashLevelForm initial={l} />
                </div>
              </details>
            ))}
            <FlashLevelForm />
          </section>
        )}
      </div>
    </Frame>
  );
}
export async function FlashSetPage({
  role,
  id,
  play = false,
}: {
  role: Role;
  id: string;
  play?: boolean;
}) {
  const { user } = await context(
      role,
      play ? PERMISSIONS.FLASH_PRESENT : PERMISSIONS.FLASH_MANAGE,
    ),
    base = `/${role.toLowerCase()}/flash-anzan`;
  if (id === "new") {
    if (!(await can(user, PERMISSIONS.FLASH_MANAGE))) notFound();
    return (
      <Frame role={role} title="Flash Anzan Studio">
        <FlashStudio base={base} />
      </Frame>
    );
  }
  const set = await getFlashSet(user, id, play).catch((error) => {
    if (error instanceof FlashError) notFound();
    throw error;
  });
  return (
    <Frame
      role={role}
      title={play ? "Flash Anzan Presentation" : "Flash Anzan Studio"}
    >
      {play ? (
        <FlashPresentation set={validateFlashSet(set)} exitHref={base} />
      ) : (
        <FlashStudio
          key={`${set.id}:${set.revision}`}
          id={set.id}
          revision={set.revision}
          initial={validateFlashSet(set)}
          base={base}
        />
      )}
    </Frame>
  );
}
export async function FlashStudentPage() {
  const { user, institute } = await context(
    Role.STUDENT,
    PERMISSIONS.FLASH_SUBMIT,
  );
  const data = await studentFlashWorkspace(user);
  const now = data.serverNow;
  return (
    <StudentPageShell
      user={user}
      institute={institute}
      title="Flash Anzan"
      subtitle="Follow the numbers, then enter the total."
    >
      <div className="space-y-6">
        <section className="sv-flash-intro">
          <div>
            <p className="sv-kicker">Your Flash level</p>
            <h2>
              {data.progress?.level.name ?? "Start at the first active level"}
            </h2>
            <p>
              Keep the app open during playback. Leaving or refreshing
              interrupts an attempt.
            </p>
          </div>
          <StudentNumberRail />
        </section>
        <section
          className="sv-flash-assignments"
          aria-labelledby="flash-assignments-title"
        >
          <h2 id="flash-assignments-title">Assigned exercises</h2>
          {data.recipients.map((r) => {
            const a = r.assignment;
            const inProgress = r.attempts.some(
              (attempt) => attempt.status === "IN_PROGRESS",
            );
            const available =
              a.status === "ACTIVE" &&
              a.opensAt.getTime() <= now &&
              (!a.dueAt || a.dueAt.getTime() > now) &&
              r.attempts.length < a.attemptLimit;
            let status = "Ready";
            if (inProgress) status = "In progress";
            else if (a.status !== "ACTIVE") status = "Assignment closed";
            else if (a.opensAt.getTime() > now) status = "Upcoming";
            else if (a.dueAt && a.dueAt.getTime() <= now)
              status = "Past deadline";
            else if (!available) status = "Attempt limit reached";

            return (
              <article className="sv-flash-assignment" key={r.id}>
                <div className="space-y-2">
                  <p className="sv-kicker">{a.level.name}</p>
                  <h3 className="text-xl font-semibold">{a.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    {a.questionCount} questions · {r.attempts.length}/
                    {a.attemptLimit} attempts
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Opens {formatDhakaDateTime(a.opensAt)}{" "}
                    {a.dueAt ? `· Due ${formatDhakaDateTime(a.dueAt)}` : ""}
                  </p>
                </div>
                <div className="sv-flash-entry">
                  <p>{status}</p>
                  <StartFlashButton
                    recipientId={r.id}
                    disabled={!available && !inProgress}
                  />
                </div>
                {r.attempts.length > 0 && (
                  <details className="sv-flash-history">
                    <summary>Attempt history ({r.attempts.length})</summary>
                    {r.attempts.map((t) => (
                      <Link
                        className="block border-t border-border py-3 text-sm hover:underline"
                        href={`/student/flash-anzan/${t.id}`}
                        key={t.id}
                      >
                        Attempt {t.attemptNumber} ·{" "}
                        {t.status.replaceAll("_", " ").toLowerCase()}{" "}
                        {t.status !== "IN_PROGRESS"
                          ? `· ${t.accuracy.toFixed(0)}%`
                          : "· Open"}
                      </Link>
                    ))}
                  </details>
                )}
              </article>
            );
          })}
          {!data.recipients.length && (
            <p className="flash-panel text-sm text-muted-foreground">
              No Flash Anzan exercises assigned yet.
            </p>
          )}
        </section>
        <details className="flash-panel">
          <summary className="cursor-pointer font-semibold">
            Flash level history ({data.history.length})
          </summary>
          <ol className="mt-4 space-y-2">
            {data.history.map((h) => (
              <li key={h.id} className="text-sm">
                {h.fromName} → {h.toName ?? "All levels completed"} · {h.status}{" "}
                · {formatDhakaDateTime(h.createdAt)}
              </li>
            ))}
          </ol>
        </details>
      </div>
    </StudentPageShell>
  );
}

export async function FlashAttemptPage({ id }: { id: string }) {
  const { user, institute } = await context(
    Role.STUDENT,
    PERMISSIONS.FLASH_SUBMIT,
  );
  const initial = await studentFlashState(user, id).catch((error) => {
    if (error instanceof FlashError) notFound();
    throw error;
  });
  return (
    <PracticeFocusShell
      instituteName={institute?.name ?? "Institute"}
      instituteLogoUrl={institute?.logoUrl}
      title="Flash Anzan"
      subtitle={
        initial.status === "IN_PROGRESS"
          ? "Stay on this screen until your attempt finishes."
          : "Review your saved attempt."
      }
      exitHref="/student/flash-anzan"
      exitLabel="Exit"
      skipLabel="Skip to playback"
    >
      <FlashStudentPlayer initial={initial} />
    </PracticeFocusShell>
  );
}
