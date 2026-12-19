import { loadStudentPageContext } from "@/server/student-page";
import { learner } from "@/server/smart-coach";
import { StudentPageShell } from "@/components/student/student-page-shell";
import { Coach } from "@/components/smart-coach/coach";
import { getCurrentSession } from "@/lib/session";
import { PERMISSIONS } from "@/lib/permissions";
import { can } from "@/server/permissions";
import { notFound } from "next/navigation";
import { createHash } from "node:crypto";
export const metadata = { title: "Smart Abacus Coach" };
export default async function CoachPage() {
  const { student, institute } = await loadStudentPageContext();
  if (!(await can(student, PERMISSIONS.COACH_LEARN))) notFound();
  const data = await learner({
    studentId: student.id,
    instituteId: student.instituteId,
  });
  const session = await getCurrentSession();
  if (!data || !session) notFound();
  const scope = createHash("sha256")
    .update(student.id + ":" + session.session.id)
    .digest("hex");
  return (
    <StudentPageShell
      user={student}
      institute={institute}
      title="Smart Abacus Coach"
      dashboard
    >
      <Coach
        name={student.name.split(" ")[0]}
        scope={scope}
        audioScope={createHash("sha256").update(student.id).digest("hex")}
        initial={data}
      />
    </StudentPageShell>
  );
}
