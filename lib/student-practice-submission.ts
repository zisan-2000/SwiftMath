import { SessionStatus } from "@/lib/generated/prisma/enums";

export type SavedPracticeStatus = "COMPLETED" | "EXPIRED";

export function isSavedPracticeStatus(
  status: SessionStatus | null,
): status is SavedPracticeStatus {
  return status === SessionStatus.COMPLETED || status === SessionStatus.EXPIRED;
}

/**
 * A lost POST response can precede its database commit. Check the receipt
 * with bounded backoff. Every retry here is read-only.
 */
export async function reconcilePracticeSubmission(
  readStatus: () => Promise<SessionStatus | null>,
  isActive: () => boolean,
): Promise<SavedPracticeStatus | null> {
  for (const delay of [0, 300, 900, 1800]) {
    if (!isActive()) return null;
    if (delay) await new Promise<void>((resolve) => setTimeout(resolve, delay));
    if (!isActive()) return null;
    try {
      const status = await readStatus();
      if (isSavedPracticeStatus(status)) return status;
      if (status === null) return null;
    } catch {
      // The network or the session-status read may fail independently of grading.
    }
  }
  return null;
}

export function practiceResultHref(sessionId: string): string {
  return `/student/practice/${encodeURIComponent(sessionId)}`;
}

export function openSavedPracticeResult(sessionId: string): void {
  const href = practiceResultHref(sessionId);
  // A document navigation re-enters the authenticated page loader and avoids
  // merging the finished result into the same in-progress App Router tree.
  // A student who left this attempt while submission was pending stays there.
  if (window.location.pathname === href) window.location.replace(href);
}
