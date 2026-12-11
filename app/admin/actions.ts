"use server";

import { revalidatePath } from "next/cache";

import { requireAdminPermission } from "@/lib/session";
import { PERMISSIONS } from "@/lib/permissions";
import { resetUserPassword, setUserActive } from "@/server/admin";
import type { ResetPasswordState } from "@/components/reset-password-form";

/**
 * Reset a teacher's or student's password. The target id is bound by the page;
 * `resetUserPassword` re-checks that the user belongs to the admin's institute.
 */
export async function resetUserPasswordAction(
  userId: string,
  targetRole: "TEACHER" | "STUDENT",
  _prevState: ResetPasswordState,
  formData: FormData,
): Promise<ResetPasswordState> {
  const role = targetRole === "TEACHER" ? "TEACHER" : "STUDENT";
  const admin = await requireAdminPermission(role === "TEACHER" ? PERMISSIONS.TEACHER_RESET_PASSWORD : PERMISSIONS.STUDENT_RESET_PASSWORD);

  const next = String(formData.get("newPassword") ?? "");
  const confirm = String(formData.get("confirmPassword") ?? "");

  if (next.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }
  if (next !== confirm) {
    return { error: "Passwords do not match." };
  }

  const ok = await resetUserPassword(admin, userId, role, next);
  if (!ok) {
    return { error: "User not found in your institute." };
  }

  return { ok: true };
}

/**
 * Enable or disable a teacher/student. The id and target state are bound by the
 * page; `setUserActive` re-checks institute membership and blocks self/admin
 * targets.
 */
export async function setUserActiveAction(
  userId: string,
  targetRole: "TEACHER" | "STUDENT",
  isActive: boolean,
): Promise<{ ok?: boolean; error?: string }> {
  const role = targetRole === "TEACHER" ? "TEACHER" : "STUDENT";
  const admin = await requireAdminPermission(role === "TEACHER" ? PERMISSIONS.TEACHER_DISABLE : PERMISSIONS.STUDENT_DISABLE);
  if (!(await setUserActive(admin, userId, role, isActive))) {
    return { error: "Account not found in your institute." };
  }
  const directory = role === "TEACHER" ? "/admin/teachers" : "/admin/students";
  revalidatePath(directory);
  revalidatePath(`${directory}/${userId}`);
  revalidatePath("/admin/groups", "layout");
  return { ok: true };
}
