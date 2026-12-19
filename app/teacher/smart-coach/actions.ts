"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/session";
import { PERMISSIONS } from "@/lib/permissions";
import { can } from "@/server/permissions";
import { withTeacherStudent } from "@/server/group-access";
import { learner } from "@/server/smart-coach";
import { starter } from "@/lib/smart-coach/lessons";

export async function advise(form: FormData) {
  const teacher = await requirePermission(PERMISSIONS.ANALYTICS_VIEW);
  if (
    teacher.role !== "TEACHER" ||
    !(await can(teacher, PERMISSIONS.STUDENT_ASSIGN_LEVEL))
  )
    redirect("/403");
  const studentId = String(form.get("student"));
  const lesson = String(form.get("lesson"));
  const note = String(form.get("note") ?? "").trim();
  const command = form.get("action");
  const owner = { studentId, instituteId: teacher.instituteId };
  const ok = await withTeacherStudent(teacher, studentId, async (db) => {
    const data = await learner(owner, db);
    const skill = data?.report.skills.find(
      (a) => a.id === lesson && a.unlocked,
    );
    if (!data?.policy.teacher || !skill || note.length > 240) return false;
    const key = { ...owner, lesson, version: starter[skill.index].version };
    const change =
      command === "assign"
        ? { assignedAt: new Date() }
        : command === "cancel"
          ? { assignedAt: null }
          : command === "confirm"
            ? { physicalAt: new Date(), physicalBy: teacher.id }
            : command === "undo"
              ? { physicalAt: null, physicalBy: null }
              : command === "note"
                ? { note }
                : null;
    if (!change) return false;
    const fields = { teacherId: teacher.id, ...change };
    await db.coachGuidance.upsert({
      where: { studentId_instituteId_lesson_version: key },
      create: { ...key, note: "", ...fields },
      update: fields,
    });
    return true;
  });
  if (!ok) redirect("/403");
  revalidatePath("/student/smart-coach");
  redirect(
    "/teacher/smart-coach?student=" +
      encodeURIComponent(studentId) +
      "&saved=1",
  );
}
