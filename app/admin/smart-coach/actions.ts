"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { PERMISSIONS } from "@/lib/permissions";
import { requireAdminPermission } from "@/lib/session";
import { release, starter } from "@/lib/smart-coach/lessons";
import { policy } from "@/lib/smart-coach/progress";
import { grant } from "@/server/coach-pass";
import { can } from "@/server/permissions";

export async function configure(form: FormData) {
  const user = await requireAdminPermission(PERMISSIONS.INSTITUTE_SETTINGS);
  if (!(await can(user, PERMISSIONS.CURRICULUM_PUBLISH))) redirect("/403");
  const p = {
    enabled: form.has("enabled"),
    guardian: form.has("guardian"),
    teacher: form.has("teacher"),
    rewards: form.has("rewards"),
    voice: form.has("voice"),
    curriculum: release(Number(form.get("count"))),
    minutes: Number(form.get("minutes") ?? 5),
    count: Number(form.get("count")),
    required: Number(form.get("required")),
    days: Number(form.get("days")),
    accuracy: Number(form.get("accuracy")),
  };
  if (
    policy(p) !== p ||
    (p.enabled &&
      (!form.has("approved") ||
        form.get("reviewed") !== release(starter.length)))
  )
    redirect("/admin/smart-coach?state=invalid");
  const { instituteId } = user;
  await prisma.$transaction(async (db) => {
    await db.institute.update({
      where: { id: instituteId },
      data: { coachPolicy: p },
    });
    if (!p.enabled || !p.guardian)
      await db.coachPass.deleteMany({ where: { instituteId } });
  });
  revalidatePath("/student");
  revalidatePath("/teacher");
  redirect("/admin/smart-coach?state=saved");
}

export async function access(_previous: string, form: FormData) {
  const user = await requireAdminPermission(PERMISSIONS.INSTITUTE_SETTINGS);
  const issue = form.get("action") === "issue";
  if (issue && !form.has("verified")) return "verify";
  if (!issue && form.get("action") !== "revoke") return "error";
  const code = await grant(
    user.instituteId,
    String(form.get("student")),
    user.id,
    issue,
  );
  return code === null ? "error" : code || "revoked";
}
