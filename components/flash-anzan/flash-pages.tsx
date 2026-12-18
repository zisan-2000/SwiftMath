import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { StudentPageShell } from "@/components/student/student-page-shell";
import { PlatformLogo } from "@/components/brand/platform-logo";
import { FlashStudentCenter } from "./flash-student-center";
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
  flashSoundPolicy,
  getFlashPreference,
  getFlashSet,
  studentFlashState,
  studentFlashWorkspace,
} from "@/server/flash-anzan";
import { validateFlashSet, FlashError } from "@/lib/flash-anzan";
import { FlashStudio } from "./flash-studio";
import { AdminSoundSettings } from "./flash-sound-settings";
import { constrainSession, readSession, resolveMix } from "@/lib/flash-sound";
import { FlashPresentation } from "./flash-presentation";
import {
  FlashAssignForm,
  FlashAssignmentButtons,
  FlashLevelForm,
  FlashPromotionButton,
} from "./flash-workspace-controls";
import { FlashStudentPlayer, PreparedFlashPlayer } from "./flash-student-player";
import { formatDhakaDateTime } from "@/lib/homework-schedule";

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
      teacherPortal={role === "TEACHER"}
      user={user}
      instituteName={institute?.name ?? "Institute"}
      instituteLogoUrl={institute?.logoUrl}
      title={title}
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
  const teacher = role === Role.TEACHER;
  const policy = !teacher && manage ? await flashSoundPolicy(user) : null;
  return (
    <Frame role={role}>
      <div className={teacher ? "flash-workspace tv7-flash space-y-8" : "flash-workspace admin-flash-workspace space-y-6"}>
        <section className="flash-banner">
          <h2 className="text-3xl font-semibold tracking-tight">
            {teacher ? "Mental arithmetic studio" : "Institute Flash workspace"}
          </h2>
          <p className="max-w-xl text-sm text-muted-foreground">
            {teacher
              ? "Build a sequence, tune the pace and assign a challenge. Every result belongs to its own Flash Anzan journey."
              : "Manage question sets, group assignments and Flash levels."}
          </p>
          {manage && (
            <Button asChild>
              <Link href={`${base}/sets/new`}>+ Create question set</Link>
            </Button>
          )}
          {teacher ? <nav className="tv7-review-actions" aria-label="Flash Anzan workspace">
            {(manage || assign || present) && <a className="tv7-secondary" href="#flash-library">Question library</a>}
            {(assign || report) && <a className="tv7-secondary" href="#flash-assignment-list">{report ? "Assignments and results" : "Assignments"}</a>}
            {levels && <a className="tv7-secondary" href="#flash-levels">Flash levels</a>}
          </nav> : (
            <nav className="flex flex-wrap gap-2" aria-label="Flash Anzan workspace">
              {(manage || assign || present) && <Button asChild variant="outline"><a href="#flash-library">Question library</a></Button>}
              {(assign || report) && <Button asChild variant="outline"><a href="#flash-assignment-list">{report ? "Assignments and results" : "Assignments"}</a></Button>}
              {levels && <Button asChild variant="outline"><a href="#flash-levels">Flash levels</a></Button>}
            </nav>
          )}
        </section>
        {(manage || assign || present) && (
          <section id="flash-library" aria-label="Question sets" className="space-y-3">
            <h2 className="text-xl font-semibold">Question library</h2>
            <div className={teacher ? "tv7-ledger" : "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"}>
              {workspace.sets.map((set) => (
                <article className={teacher ? "tv7-work-row" : "flash-panel space-y-3"} key={set.id}>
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
        {policy && <AdminSoundSettings initial={policy} />}
        {(report || assign) && (
          <section id="flash-assignment-list" className="space-y-4">
            <h2 className="text-xl font-semibold">
              {report ? "Assignments & saved results" : "Assignments"}
            </h2>
        {assign && (
          <details className={teacher ? "tv7-disclosure" : "space-y-3 rounded-xl border bg-card p-4"}>
            <summary className="min-h-8 cursor-pointer font-semibold">Assign Flash Anzan</summary>
            <FlashAssignForm
              sets={workspace.sets.filter((s) => s.status === "PUBLISHED")}
              levels={workspace.levels.filter((l) => l.isActive)}
              groups={workspace.groups}
            />
          </details>
        )}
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
                      Available {formatDhakaDateTime(a.opensAt)}{" "}
                      {a.dueAt ? `→ ${formatDhakaDateTime(a.dueAt)}` : "· No due time"}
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
                                {formatDhakaDateTime(t.startedAt)} →{" "}
                                {t.completedAt ? formatDhakaDateTime(t.completedAt) : "In progress"}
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
          <section id="flash-levels" className="space-y-4">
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
            <details className={teacher ? "tv7-disclosure" : "space-y-3 rounded-xl border bg-card p-4"}>
              <summary className="min-h-8 cursor-pointer font-semibold">Add Flash level</summary>
              <FlashLevelForm />
            </details>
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
        <FlashStudio base={base} policy={await flashSoundPolicy(user)} />
      </Frame>
    );
  }
  const set = await getFlashSet(user, id, play).catch((error) => {
    if (error instanceof FlashError) notFound();
    throw error;
  });
  const policy = await flashSoundPolicy(user, play);
  const session = set.soundSettings == null ? null : constrainSession(policy, readSession(set.soundSettings));
  return (
    <Frame
      role={role}
      title={play ? "Flash Anzan Presentation" : "Flash Anzan Studio"}
    >
      {play ? (
        <div className={role === Role.TEACHER ? "tv7-presentation" : undefined}>
          <FlashPresentation set={validateFlashSet(set)} mix={resolveMix(policy, session, set.soundEnabled)} exitHref={base} />
        </div>
      ) : (
        <FlashStudio
          key={`${set.id}:${set.revision}`}
          id={set.id}
          revision={set.revision}
          initial={validateFlashSet(set)}
          policy={policy}
          initialSound={session}
          base={base}
        />
      )}
    </Frame>
  );
}
export async function FlashStudentPage() {
  const { user, institute } = await context(Role.STUDENT, PERMISSIONS.FLASH_SUBMIT);
  const data = await studentFlashWorkspace(user);
  return (
    <StudentPageShell user={user} institute={institute} title="Flash Anzan" subtitle="Watch the signed numbers, then enter the total.">
      <FlashStudentCenter data={data} />
    </StudentPageShell>
  );
}

function FlashFocusFrame({ institute, children, showCenterLink = false }: {
  institute: Awaited<ReturnType<typeof loadInstituteBranding>>;
  children: ReactNode;
  showCenterLink?: boolean;
}) {
  return (
    <div className="atelier-theme flash-attempt-shell">
      <a className="flash-skip-link" href="#flash-attempt-main">Skip to attempt</a>
      <header className="flash-focus-header">
        <div>
          {institute?.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={institute.logoUrl} alt="" />
          ) : <PlatformLogo variant="mark" alt="" sizes="32px" />}
          <span>{institute?.name ?? "Institute"}</span>
        </div>
        {showCenterLink && <Link href="/student/flash-anzan">Flash Anzan Center</Link>}
      </header>
      <main id="flash-attempt-main" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}

export async function FlashPreparePage({ recipientId }: { recipientId: string }) {
  const { user, institute } = await context(Role.STUDENT, PERMISSIONS.FLASH_SUBMIT);
  const [workspace, preference] = await Promise.all([studentFlashWorkspace(user), getFlashPreference(user)]);
  const exercise = workspace.recipients.find(({ id }) => id === recipientId);
  if (!exercise) notFound();
  return (
    <FlashFocusFrame institute={institute}>
      <PreparedFlashPlayer recipientId={recipientId} name={exercise.assignment.name}
        preference={preference}
        unavailable={exercise.status !== "ready"} lastAttemptId={exercise.attempts[0]?.id} />
    </FlashFocusFrame>
  );
}

export async function FlashAttemptPage({ id }: { id: string }) {
  const { user, institute } = await context(Role.STUDENT, PERMISSIONS.FLASH_SUBMIT);
  const initial = await studentFlashState(user, id).catch((error) => {
    if (error instanceof FlashError) notFound();
    throw error;
  });
  return (
    <FlashFocusFrame institute={institute} showCenterLink={initial.status !== "IN_PROGRESS"}>
      <FlashStudentPlayer key={id} initial={initial} />
    </FlashFocusFrame>
  );
}
