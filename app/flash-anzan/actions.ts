"use server";

import { requireUser } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { FlashError, type FlashPlaybackReceipt, type FlashRule, type FlashSequenceResponse } from "@/lib/flash-anzan";
import {
  assignFlashSet,
  approveFlashPromotion,
  saveFlashLevel,
  saveFlashSoundPolicy,
  saveFlashSet,
  setFlashAssignmentStatus,
  startFlashAttempt,
  studentFlashSequence,
  studentFlashState,
  type FlashAssignmentInput,
} from "@/server/flash-anzan";

async function perform<T>(
  work: (user: Awaited<ReturnType<typeof requireUser>>) => Promise<T>,
  revalidate = true,
) {
  const user = await requireUser();
  try {
    const value = await work(user);
    if (revalidate) revalidatePath(`/${user.role.toLowerCase()}/flash-anzan`, "layout");
    return { ok: true as const, value };
  } catch (error) {
    if (error instanceof FlashError)
      return { ok: false as const, error: error.message };
    // No answer, identity, credentials or raw DB exception in diagnostics.
    console.error("[flash-anzan] operation_failed", {
      type: error instanceof Error ? error.name : "unknown",
    });
    return {
      ok: false as const,
      error:
        "Could not confirm your changes. Check your connection and reload the saved version before retrying.",
    };
  }
}
export async function saveSetAction(
  input: unknown,
  options: { id?: string; revision?: number; publish?: boolean },
) {
  return perform((user) => saveFlashSet(user, input, options));
}
export async function saveSoundPolicyAction(input: unknown) {
  return perform(user => saveFlashSoundPolicy(user, input));
}
export async function assignAction(input: FlashAssignmentInput) {
  return perform((user) => assignFlashSet(user, input));
}
export async function assignmentStatusAction(id: string, status: string) {
  return perform((user) => setFlashAssignmentStatus(user, id, status));
}
export async function levelAction(
  input: {
    id?: string;
    name: string;
    orderIndex: number;
    isActive: boolean;
  } & FlashRule,
) {
  return perform((user) => saveFlashLevel(user, input));
}
export async function promotionAction(id: string) {
  return perform((user) => approveFlashPromotion(user, id));
}
export async function startFlashAction(recipientId: string) {
  return perform((user) => startFlashAttempt(user, recipientId), false);
}

export async function flashSequenceAction(id: string, position: number): Promise<FlashSequenceResponse> {
  const user = await requireUser();
  try {
    return await studentFlashSequence(user, id, position);
  } catch (error) {
    if (!(error instanceof FlashError)) {
      console.error("[flash-anzan] sequence_failed", {
        type: error instanceof Error ? error.name : "unknown",
      });
    }
    return { status: "unavailable" };
  }
}

export async function flashStateAction(
  id: string,
  command?: { position: number; answer: number | null } | "interrupt",
  receipt?: FlashPlaybackReceipt,
) {
  // Playback refresh is uncached but must not invalidate the whole page every tick.
  const user = await requireUser();
  try {
    return {
      ok: true as const,
      value: await studentFlashState(user, id, command, receipt),
    };
  } catch (error) {
    if (error instanceof FlashError)
      return { ok: false as const, error: error.message };
    console.error("[flash-anzan] playback_failed", {
      type: error instanceof Error ? error.name : "unknown",
    });
    return {
      ok: false as const,
      error:
        "Connection interrupted. Retry to retrieve the saved attempt; the server timer continues.",
    };
  }
}
