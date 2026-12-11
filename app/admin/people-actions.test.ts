import { beforeEach, describe, expect, it, vi } from "vitest";
import { PERMISSIONS } from "@/lib/permissions";
import { resetUserPasswordAction, setUserActiveAction } from "./actions";

const mocks = vi.hoisted(() => ({ requireAdmin: vi.fn(), setActive: vi.fn(), reset: vi.fn(), revalidate: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidate }));
vi.mock("@/lib/session", () => ({ requireAdminPermission: mocks.requireAdmin }));
vi.mock("@/server/admin", () => ({ setUserActive: mocks.setActive, resetUserPassword: mocks.reset }));

const admin = { id: "admin", instituteId: "institute-a" };

describe("Admin people account actions", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.requireAdmin.mockResolvedValue(admin);
    mocks.setActive.mockResolvedValue(true);
    mocks.reset.mockResolvedValue(true);
  });

  it.each([
    ["TEACHER", PERMISSIONS.TEACHER_DISABLE, "/admin/teachers"],
    ["STUDENT", PERMISSIONS.STUDENT_DISABLE, "/admin/students"],
  ] as const)("uses the matching %s status permission and refreshes its profile", async (role, permission, directory) => {
    await expect(setUserActiveAction("person", role, false)).resolves.toEqual({ ok: true });
    expect(mocks.requireAdmin).toHaveBeenCalledWith(permission);
    expect(mocks.setActive).toHaveBeenCalledWith(admin, "person", role, false);
    expect(mocks.revalidate).toHaveBeenCalledWith(directory + "/person");
  });

  it("reports failure for a teacher ID outside the scoped role or institute", async () => {
    mocks.setActive.mockResolvedValue(false);
    await expect(setUserActiveAction("other", "TEACHER", true)).resolves.toEqual({ error: "Account not found in your institute." });
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });

  it.each([
    ["TEACHER", PERMISSIONS.TEACHER_RESET_PASSWORD],
    ["STUDENT", PERMISSIONS.STUDENT_RESET_PASSWORD],
  ] as const)("uses the matching %s password permission and target role", async (role, permission) => {
    const form = new FormData();
    form.set("newPassword", "synthetic-password");
    form.set("confirmPassword", "synthetic-password");
    await expect(resetUserPasswordAction("person", role, {}, form)).resolves.toEqual({ ok: true });
    expect(mocks.requireAdmin).toHaveBeenCalledWith(permission);
    expect(mocks.reset).toHaveBeenCalledWith(admin, "person", role, "synthetic-password");
  });

  it("stops before mutating when the role capability is denied", async () => {
    mocks.requireAdmin.mockRejectedValue(new Error("Permission denied"));
    await expect(setUserActiveAction("teacher", "TEACHER", false)).rejects.toThrow("Permission denied");
    expect(mocks.setActive).not.toHaveBeenCalled();
  });
});
