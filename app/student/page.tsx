import type { Metadata } from "next";
import { CoachEntry } from "@/components/smart-coach/entry";
import Link from "next/link";
import { LockKeyhole, Play } from "lucide-react";
import { StartExamButton } from "@/components/student/start-exam-button";
import { DashboardStartPracticeButton } from "@/components/student/dashboard-start-practice-button";
import { startSessionAction } from "@/app/student/practice/actions";
import { StudentDashboard } from "@/components/dashboard/student-dashboard";
import { prisma } from "@/lib/prisma";
import { PracticeMode } from "@/lib/generated/prisma/enums";
import { getStudentPracticeAnalytics } from "@/server/analytics";
import { getStudentInProgressSession } from "@/server/practice";
import { getStudentInstituteRank } from "@/server/ranking";
import { getStudentGamificationSummary } from "@/server/student-gamification";
import { getOwnClassPerformanceHistory } from "@/server/class-performance";
import { getStudentPendingScheduledExam } from "@/server/scheduled-exam";
import { getStudentDashboardHomework } from "@/server/student-dashboard-homework";
import { checkStudentLevelAccess } from "@/server/level-access";
import { syncStudentScheduledExamNotifications } from "@/server/notifications";
import { loadStudentPageContext } from "@/server/student-page";
import { startExamAction } from "@/app/student/actions";
import { formatDhakaDateTime } from "@/lib/homework-schedule";
import { findStudentDailyMission } from "@/server/student-daily-mission";
import { can } from "@/server/permissions";
import { PERMISSIONS } from "@/lib/permissions";
import { StudentPageShell } from "@/components/student/student-page-shell";
import { Button } from "@/components/ui/button";
import { InstallAppButton } from "@/components/pwa/install-app-button";
import { APP_NAME } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Student",
};

function resolveExamErrorMessage(code: string | undefined): string | null {
  if (!code) return null;
  if (code === "start-failed") return "Could not open the exam. Check your connection and try again.";
  if (code === "locked") {
    return "This exam level is locked for you. Ask your teacher if you think this is a mistake.";
  }
  try {
    return decodeURIComponent(code);
  } catch {
    return code;
  }
}

/**
 * STUDENT dashboard. Shows current group and level with shortcuts to practice
 * and ranking.
 */
export default async function StudentDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ examError?: string }>;
}) {
  const { examError } = await searchParams;
  const examErrorMessage = resolveExamErrorMessage(examError);

  const { student: user, institute } = await loadStudentPageContext();

  await syncStudentScheduledExamNotifications(user.id, user.instituteId);
  const now = new Date();

  const [
    profile,
    practice,
    pendingSession,
    pendingExam,
    instituteRank,
    gamification,
    classPerformance,
    homework,
    missionResult,
    mayStartPractice,
    mayStartExam,
  ] = await Promise.all([
    prisma.user.findUnique({
      where: { id: user.id },
      select: {
        group: { select: { name: true } },
        currentLevel: { select: { id: true, name: true } },
        academicLevel: { select: { name: true } },
      },
    }),
    getStudentPracticeAnalytics(user.id),
    getStudentInProgressSession(user.id),
    getStudentPendingScheduledExam(user.id),
    getStudentInstituteRank(user.id, user.instituteId),
    getStudentGamificationSummary(user.id),
    getOwnClassPerformanceHistory(user.id, user.instituteId),
    getStudentDashboardHomework(user.id, user.instituteId, now),
    findStudentDailyMission(user.id, user.instituteId, now),
    can(user, PERMISSIONS.STUDENT_PRACTICE_START),
    can(user, PERMISSIONS.STUDENT_EXAM_START),
  ]);

  const showPracticeInProgress =
    pendingSession != null && pendingSession.mode !== PracticeMode.EXAM;

  const examBlockedByPractice =
    pendingExam != null &&
    pendingExam.inProgressSessionId == null &&
    pendingSession != null &&
    pendingSession.mode !== PracticeMode.EXAM;

  const startAccess = !pendingExam && !showPracticeInProgress && profile?.currentLevel
    ? await checkStudentLevelAccess(user.id, user.instituteId, profile.currentLevel.id)
    : null;
  const practiceUnavailable = startAccess?.allowed === false || !mayStartPractice;
  const actionTone = pendingExam ? "exam" : showPracticeInProgress || (profile?.currentLevel && !practiceUnavailable) ? "practice" : "waiting";

  const nextAction = pendingExam ? (
    <>
      <p className="atelier-action-label" data-priority="exam">
        {pendingExam.inProgressSessionId
          ? "Exam in progress"
          : "Scheduled exam available"}
      </p>
      <h2>
        {pendingExam.title ?? "Scheduled exam"}
      </h2>
      <p>
        {pendingExam.level.name} · pass at {pendingExam.level.passAccuracy}% ·
        closes{" "}<time dateTime={pendingExam.closesAt.toISOString()}>{formatDhakaDateTime(pendingExam.closesAt)}</time>
      </p>
      {examBlockedByPractice && (
        <p className="atelier-action-note">
          Finish your current practice session before starting this exam.
        </p>
      )}
      {pendingExam.inProgressSessionId ? (
        <Button asChild size="lg" className="atelier-primary-action">
          <Link href={`/student/practice/${pendingExam.inProgressSessionId}`}>
            <Play className="size-4" />
            Resume exam
          </Link>
        </Button>
      ) : examBlockedByPractice ? (
        <Button asChild size="lg" variant="secondary" className="atelier-primary-action">
          <Link href={`/student/practice/${pendingSession!.id}`}>
            <Play className="size-4" />
            Resume practice
          </Link>
        </Button>
      ) : mayStartExam ? (
        <form action={startExamAction}>
          <input type="hidden" name="scheduledExamId" value={pendingExam.id} />
          <StartExamButton />
        </form>
      ) : (
        <p className="atelier-action-note">Ask your teacher for access to start this exam.</p>
      )}
    </>
  ) : showPracticeInProgress && pendingSession ? (
    <>
      <p className="atelier-action-label">Practice in progress</p>
      <h2>
        {pendingSession.level.name}
      </h2>
      <p>
        {pendingSession.mode === PracticeMode.REVIEW
          ? "Review mode — no timer"
          : pendingSession.mode === PracticeMode.CHALLENGE
            ? "Challenge mode — harder timed drill"
            : "Timed practice — pick up where you left off"}
      </p>
      <Button asChild size="lg" className="atelier-primary-action">
        <Link href={`/student/practice/${pendingSession.id}`}>
          <Play className="size-4" />
          Resume practice
        </Link>
      </Button>
    </>
  ) : profile?.currentLevel && practiceUnavailable ? (
    <>
      <p className="atelier-action-label"><LockKeyhole size={14} aria-hidden="true" /> Practice locked</p>
      <h2>{profile?.currentLevel?.name}</h2>
      <p>{startAccess?.message ?? "Ask your teacher about access to Standard Practice."}</p>
      <Link href="/student/practice" className="atelier-dashboard-link">View practice options</Link>
    </>
  ) : profile?.currentLevel ? (
    <>
      <p className="atelier-action-label">Next practice</p>
      <h2>{profile.currentLevel.name}</h2>
      <p>One timed set at your current practice level.</p>
      <form action={startSessionAction}>
        <DashboardStartPracticeButton />
      </form>
    </>
  ) : (
    <>
      <p className="atelier-action-label"><LockKeyhole size={14} aria-hidden="true" /> Teacher assignment</p>
      <h2>
        Waiting for your starting level
      </h2>
      <p>
        Ask your teacher to assign a practice sub-level.
      </p>
      <Link href="/student/homework" className="atelier-dashboard-link">
        Check your homework
      </Link>
    </>
  );
  return (
    <StudentPageShell
      dashboard
      user={user}
      institute={institute}
      title="Home"
    >
      <StudentDashboard
        coach={institute?.coachEnabled && await can(user, PERMISSIONS.COACH_LEARN) ? <CoachEntry studentId={user.id} instituteId={user.instituteId} /> : null}
        studentName={user.name}
        academicLevel={profile?.academicLevel?.name ?? null}
        currentLevel={profile?.currentLevel?.name ?? null}
        groupName={profile?.group?.name ?? null}
        practice={practice}
        gamification={gamification}
        rank={instituteRank}
        classPerformance={classPerformance}
        nextAction={nextAction}
        actionTone={actionTone}
        practiceLocked={startAccess?.allowed === false}
        actionError={examErrorMessage}
        homework={homework}
        missionResult={missionResult}
        canWorkOnMission={actionTone === "practice" && (!pendingSession || pendingSession.mode === PracticeMode.STANDARD)}
        now={now}
      />
      <div className="sv-dashboard-utility">
        <InstallAppButton appName={institute?.name ?? APP_NAME} size="sm" />
      </div>
    </StudentPageShell>
  );
}
