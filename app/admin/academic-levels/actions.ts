"use server";

import { revalidatePath } from "next/cache";
import { Role } from "@/lib/generated/prisma/enums";
import { PERMISSIONS } from "@/lib/permissions";
import { requireAdminPermission } from "@/lib/session";
import { AcademicLevelError, createAcademicLevel, updateAcademicLevel } from "@/server/academic-levels";

export type AcademicLevelFormState = { ok?: boolean; error?: string };

function readAcademicLevel(formData: FormData) {
  return { name: String(formData.get("name") ?? ""), orderIndex: Number(formData.get("orderIndex")) };
}

function saveError(error: unknown): AcademicLevelFormState {
  if (error instanceof AcademicLevelError) return { error: error.message };
  if (typeof error === "object" && error && "code" in error && error.code === "P2002") {
    return { error: "That order is already in use." };
  }
  throw error;
}

export async function createAcademicLevelAction(
  _previous: AcademicLevelFormState,
  formData: FormData,
): Promise<AcademicLevelFormState> {
  const admin = await requireAdminPermission(PERMISSIONS.ACADEMIC_LEVEL_MANAGE);
  try {
    await createAcademicLevel({ id: admin.id, instituteId: admin.instituteId, role: Role.ADMIN }, readAcademicLevel(formData));
  } catch (error) {
    return saveError(error);
  }
  revalidatePath("/admin/academic-levels");
  revalidatePath("/admin");
  return { ok: true };
}

export async function updateAcademicLevelAction(
  levelId: string,
  _previous: AcademicLevelFormState,
  formData: FormData,
): Promise<AcademicLevelFormState> {
  const admin = await requireAdminPermission(PERMISSIONS.ACADEMIC_LEVEL_MANAGE);
  try {
    await updateAcademicLevel({ id: admin.id, instituteId: admin.instituteId, role: Role.ADMIN }, levelId, {
      ...readAcademicLevel(formData),
      isActive: formData.get("isActive") === "on",
    });
  } catch (error) {
    return saveError(error);
  }
  revalidatePath("/admin/academic-levels");
  revalidatePath("/admin/students", "layout");
  revalidatePath("/admin/groups", "layout");
  revalidatePath("/admin");
  return { ok: true };
}
