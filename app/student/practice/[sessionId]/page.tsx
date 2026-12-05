import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { SessionStatus, PracticeMode } from "@/lib/generated/prisma/enums";
import { resolveChallengePassAccuracy } from "@/lib/challenge-mode";
import { PERMISSIONS } from "@/lib/permissions";
import { checkStudentLevelAccess } from "@/server/level-access";
import { can } from "@/server/permissions";
import { getStudentInProgressSession } from "@/server/practice";
import { loadStudentPracticeSessionContext } from "@/server/student-page";
import { StudentPageShell } from "@/components/student/student-page-shell";
import { PracticeFocusShell } from "@/components/student/practice-focus-shell";
import { PracticeRunner } from "@/components/student/practice-runner";
import { PracticeResult } from "@/components/student/practice-result";
import { ClearPracticeDraft } from "@/components/student/clear-practice-draft";
import { practiceDraftKey } from "@/lib/student-practice-draft";
import { startSessionAction } from "../actions";

export const metadata: Metadata = { title: "Practice session" };

const modes = {
  STANDARD: { label: "Standard practice", description: "Submit before the time ends." },
  CHALLENGE: { label: "Challenge mode", description: "A timed drill for speed and accuracy." },
  REVIEW: { label: "Review mode", description: "Work through the questions at your own pace." },
  EXAM: { label: "Scheduled exam", description: "One attempt. Submit before the time ends." },
} satisfies Record<PracticeMode, { label: string; description: string }>;

export default async function PracticeSessionPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  const { student, institute, session, serverNow } = await loadStudentPracticeSessionContext(sessionId);
  const draftKey = practiceDraftKey(student.instituteId, student.id, session.id);
  const mode = modes[session.mode];

  if (session.status === SessionStatus.IN_PROGRESS) {
    const isExam = session.mode === PracticeMode.EXAM;
    const passTarget = session.mode === PracticeMode.CHALLENGE
      ? resolveChallengePassAccuracy(session.level.passAccuracy)
      : session.level.passAccuracy;
    const subtitle = isExam && session.scheduledExam?.title
      ? `${session.scheduledExam.title} · ${mode.description}`
      : session.mode === PracticeMode.REVIEW
        ? mode.description
        : `${mode.description} Pass target ${passTarget}%.`;
    const questions = session.questions.map(({ id, index, prompt }) => ({ id, index, prompt }));
    return (
      <PracticeFocusShell
        instituteName={institute?.name ?? "Institute"}
        instituteLogoUrl={institute?.logoUrl}
        title={session.level.name}
        subtitle={subtitle}
        exitHref={isExam ? "/student" : "/student/practice"}
        exitLabel={isExam ? "Exit exam" : "Exit"}
        assessment={{ mode: session.mode, label: mode.label }}
      >
        <PracticeRunner
          key={session.id}
          sessionId={session.id}
          draftKey={draftKey}
          serverNow={serverNow}
          mode={session.mode}
          timed={session.mode !== PracticeMode.REVIEW}
          expiresAt={session.expiresAt.toISOString()}
          questions={questions}
        />
      </PracticeFocusShell>
    );
  }

  const isExam = session.mode === PracticeMode.EXAM;
  const [profile, mayStart, unfinished] = await Promise.all([
    !isExam || session.leveledUp ? prisma.user.findUnique({
      where: { id: student.id },
      select: { currentLevel: { select: { id: true, name: true } } },
    }) : null,
    isExam ? false : can(student, PERMISSIONS.STUDENT_PRACTICE_START),
    isExam ? null : getStudentInProgressSession(student.id),
  ]);
  const level = profile?.currentLevel;
  const canRetry = mayStart && !unfinished && !!level
    && (await checkStudentLevelAccess(student.id, student.instituteId, level.id)).allowed;
  return (
    <StudentPageShell user={student} institute={institute} title="Results">
      <ClearPracticeDraft draftKey={draftKey} />
      <PracticeResult session={session} modeLabel={mode.label} currentLevel={level?.name ?? null} canRetry={canRetry} startAction={startSessionAction} />
    </StudentPageShell>
  );
}
