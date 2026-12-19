import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { loadTeacherPageContext } from "@/server/teacher-page";
import { teacherGroupScope } from "@/server/group-access";
import { can } from "@/server/permissions";
import { PERMISSIONS } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { policy } from "@/lib/smart-coach/progress";
import { historySelect, report } from "@/server/smart-coach";
import { TeacherPageShell } from "@/components/teacher/teacher-page-shell";
import {
  TeacherFacts,
  TeacherWorkspaceSection,
} from "@/components/teacher/v7/workspace";
import { Button } from "@/components/ui/button";
import { advise } from "./actions";

export default async function Insights({
  searchParams,
}: {
  searchParams: Promise<{ student?: string; saved?: string; group?: string }>;
}) {
  const { teacher, institute } = await loadTeacherPageContext();
  if (!(await can(teacher, PERMISSIONS.ANALYTICS_VIEW))) redirect("/403");
  const { student, group, saved } = await searchParams;
  const p = policy(
    (
      await prisma.institute.findUniqueOrThrow({
        where: { id: teacher.instituteId },
        select: { coachPolicy: true },
      })
    ).coachPolicy,
  );
  if (!p.enabled) notFound();
  const write =
    p.teacher && (await can(teacher, PERMISSIONS.STUDENT_ASSIGN_LEVEL));
  const groups = await prisma.group.findMany({
    where: teacherGroupScope(teacher),
    select: { id: true, name: true },
  });
  const roster = await prisma.user.findMany({
    where: {
      instituteId: teacher.instituteId,
      role: "STUDENT",
      isActive: true,
      group: teacherGroupScope(teacher),
      groupId: group || undefined,
    },
    select: {
      id: true,
      name: true,
      group: { select: { name: true } },
      ...historySelect,
    },
    orderBy: { name: "asc" },
  });
  const list = roster
    .map((user) => ({ user, data: report(p, user) }))
    .sort(
      (a, b) =>
        Number(b.data.skills.some((s) => s.revision)) -
        Number(a.data.skills.some((s) => s.revision)),
    );
  const errorCounts = new Map<string, number>();
  for (const learner of list)
    for (const skill of learner.data.skills)
      for (const error of skill.mistakes)
        errorCounts.set(error, (errorCounts.get(error) ?? 0) + 1);
  const selected = list.find((a) => a.user.id === student);
  if (student && !selected) notFound();
  return (
    <TeacherPageShell
      user={teacher}
      institute={institute}
      title="Smart Coach insights"
      subtitle="Digital practice and physical observation are tracked separately."
    >
      <div className="grid gap-6">
        <TeacherFacts
          facts={[
            { label: "Learners", value: list.length },
            {
              label: "Active in 7 days",
              value: list.filter((a) => a.data.week.some((w) => w.count))
                .length,
            },
            {
              label: "Review suggested",
              value: list.filter((a) => a.data.skills.some((s) => s.revision))
                .length,
            },
          ]}
        />
        <TeacherWorkspaceSection
          title="Learning progress"
          description="Select a learner to review recent evidence."
        >
          <form className="my-4 flex flex-wrap gap-2">
            <select
              aria-label="Group"
              className="max-w-full rounded-lg border bg-background p-2"
              name="group"
              defaultValue={group}
            >
              <option value="">All assigned groups</option>
              {groups.map((g) => (
                <option value={g.id} key={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
            <Button type="submit">Filter</Button>
          </form>
          {errorCounts.size > 0 && (
            <p className="my-4">
              Common mistakes · last five sessions per skill ·{" "}
              {Array.from(errorCounts)
                .sort((a, b) => b[1] - a[1])
                .map(([kind, count]) => kind + " × " + count)
                .join(" · ")}
            </p>
          )}
          {!list.length && <p>No active learners in this selection.</p>}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {list.map(({ user, data }) => (
              <Link
                key={user.id}
                prefetch={false}
                className="rounded-xl border bg-card p-4 wrap-anywhere"
                href={
                  "?student=" +
                  encodeURIComponent(user.id) +
                  (group ? "&group=" + encodeURIComponent(group) : "") +
                  "#details"
                }
              >
                <strong>{user.name}</strong> · {user.group?.name}
                <p>
                  {data.completed} lessons ·{" "}
                  {data.skills.filter((a) => a.passed).length} independent
                </p>
                <p>
                  {data.skills.some((a) => a.revision)
                    ? "Review suggested"
                    : data.next.assigned
                      ? "Assigned"
                      : "Next"}{" "}
                  · {data.next.title}
                </p>
              </Link>
            ))}
          </div>
        </TeacherWorkspaceSection>
        {selected && (
          <TeacherWorkspaceSection
            id="details"
            title={selected.user.name}
            description="Last five sessions per skill. Independent counts first tries without help."
          >
            <p>
              Physical skills confirmed · {selected.data.physicalCount}/
              {p.count}.{" "}
              {selected.data.readyForReview
                ? "Review readiness for advanced practice in person. Exam and Flash Anzan eligibility remain separate."
                : "Continue the foundation sequence."}
            </p>
            {selected.data.archived.map((a) => (
              <p key={a.label}>
                Earlier course · {a.label} · {a.count} sessions
              </p>
            ))}
            {saved && <p role="status">Guidance saved.</p>}
            {selected.data.skills
              .filter((a) => a.unlocked || a.runs)
              .map((a) => (
                <section
                  className="my-4 grid gap-3 rounded-xl border bg-card p-4"
                  key={a.id}
                >
                  <h3 className="font-semibold">
                    {a.title} · {a.status}
                  </h3>
                  <p>
                    {a.runs ? (
                      <>
                        Independent {a.independent}/{a.trials} · Guided or
                        corrected {a.assisted} · After demonstration {a.demo} ·
                        Hints {a.hints}
                        {a.support && (
                          <span className="block">
                            Followed {a.support.guided} · Practice{" "}
                            {a.support.practice} · With hints {a.support.hinted}{" "}
                            · Corrected {a.support.corrected}
                          </span>
                        )}
                      </>
                    ) : (
                      "Awaiting first lesson"
                    )}
                  </p>
                  {a.mistakes.length > 0 && (
                    <p>
                      Frequent errors ·{" "}
                      {[...new Set(a.mistakes)]
                        .map(
                          (m) =>
                            m +
                            " × " +
                            a.mistakes.filter((x) => x === m).length,
                        )
                        .join(", ")}
                    </p>
                  )}
                  {a.assigned && (
                    <p>
                      Practice assigned ·{" "}
                      {new Date(a.teacher!.assigned).toLocaleDateString(
                        "en-GB",
                        {
                          timeZone: "Asia/Dhaka",
                        },
                      )}
                    </p>
                  )}
                  {!!a.teacher?.physical && (
                    <p>
                      Physical skill confirmed ·{" "}
                      {new Date(a.teacher.physical).toLocaleDateString(
                        "en-GB",
                        {
                          timeZone: "Asia/Dhaka",
                        },
                      )}
                    </p>
                  )}
                  {write && a.unlocked ? (
                    <form
                      className="flex flex-wrap items-center gap-2"
                      action={advise}
                    >
                      <input
                        type="hidden"
                        name="student"
                        value={selected.user.id}
                      />
                      <input type="hidden" name="lesson" value={a.id} />
                      <Button
                        name="action"
                        type="submit"
                        value={a.assigned ? "cancel" : "assign"}
                      >
                        {a.assigned ? "Cancel assignment" : "Assign practice"}
                      </Button>
                      <Button
                        name="action"
                        type="submit"
                        variant="outline"
                        value={a.teacher?.physical ? "undo" : "confirm"}
                      >
                        {a.teacher?.physical
                          ? "Remove confirmation"
                          : "Confirm physical skill"}
                      </Button>
                      <label className="w-full">
                        Guardian observation
                        <textarea
                          className="block w-full rounded-lg border p-2"
                          maxLength={240}
                          name="note"
                          defaultValue={a.teacher?.note}
                        />
                      </label>
                      <Button
                        variant="outline"
                        name="action"
                        type="submit"
                        value="note"
                      >
                        Save observation
                      </Button>
                    </form>
                  ) : (
                    <p>{a.teacher?.note}</p>
                  )}
                </section>
              ))}
          </TeacherWorkspaceSection>
        )}
      </div>
    </TeacherPageShell>
  );
}
