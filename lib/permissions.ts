import { Role } from "@/lib/generated/prisma/enums";

export const PERMISSIONS = {
  FLASH_MANAGE: "flash_anzan:manage",
  FLASH_ASSIGN: "flash_anzan:assign",
  FLASH_PRESENT: "flash_anzan:present",
  FLASH_REPORT: "flash_anzan:report",
  FLASH_LEVEL_MANAGE: "flash_anzan:level_manage",
  COACH_LEARN: "coach:learn",
  FLASH_START: "flash_anzan:start",
  FLASH_SUBMIT: "flash_anzan:submit",
  TEACHER_CREATE: "teacher:create",
  TEACHER_DISABLE: "teacher:disable",
  TEACHER_RESET_PASSWORD: "teacher:reset_password",
  TEACHER_PERMISSIONS_MANAGE: "teacher:permissions:manage",

  STUDENT_CREATE: "student:create",
  STUDENT_DISABLE: "student:disable",
  STUDENT_RESET_PASSWORD: "student:reset_password",
  STUDENT_ASSIGN_GROUP: "student:assign_group",
  STUDENT_ASSIGN_LEVEL: "student:assign_level",
  STUDENT_ASSIGN_ACADEMIC_LEVEL: "student:assign_academic_level",
  STUDENT_EXPORT: "student:export",
  STUDENT_PERMISSIONS_MANAGE: "student:permissions:manage",
  STUDENT_PRACTICE_START: "student:practice:start",
  STUDENT_PRACTICE_SUBMIT: "student:practice:submit",
  STUDENT_EXAM_START: "student:exam:start",
  STUDENT_HOMEWORK_SUBMIT: "student:homework:submit",

  GROUP_MANAGE: "group:manage",
  GROUP_ASSIGN_TEACHER: "group:assign_teacher",
  GROUP_QUESTION_OVERRIDE: "group:question:override",
  CLASS_PERFORMANCE_MANAGE: "class_performance:manage",
  HOMEWORK_MANAGE: "homework:manage",

  LEVEL_MANAGE: "level:manage",
  ACADEMIC_LEVEL_MANAGE: "academic_level:manage",
  QUESTION_MANAGE: "question:manage",
  QUESTION_PUBLISH: "question:publish",
  CURRICULUM_PUBLISH: "curriculum:publish",

  EXAM_SCHEDULE: "exam:schedule",
  EXAM_CANCEL: "exam:cancel",

  INSTITUTE_SETTINGS: "institute:settings",
  INSTITUTE_BRANDING: "institute:branding",

  ANALYTICS_VIEW: "analytics:view",
  REPORT_VIEW: "report:view",
  REPORT_EXPORT: "report:export",
  ACTIVITY_VIEW: "activity:view",

  INSTITUTE_CREATE: "institute:create",
  INSTITUTE_UPDATE: "institute:update",
  INSTITUTE_TOGGLE_ACTIVE: "institute:toggle_active",
  ADMIN_CREATE: "admin:create",
  ADMIN_DISABLE: "admin:disable",
  ADMIN_RESET_PASSWORD: "admin:reset_password",
  ADMIN_PERMISSIONS_MANAGE: "admin:permissions:manage",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];
export const FLASH_STAFF_PERMISSIONS = [PERMISSIONS.FLASH_MANAGE, PERMISSIONS.FLASH_ASSIGN, PERMISSIONS.FLASH_PRESENT, PERMISSIONS.FLASH_REPORT, PERMISSIONS.FLASH_LEVEL_MANAGE] as const;

export type PermissionScope = "institute" | "platform";

export interface PermissionMetadata {
  label: string;
  description: string;
  domain: string;
  scope: PermissionScope;
  assignableTo: Role[];
}

export const PERMISSION_METADATA = {
  [PERMISSIONS.FLASH_MANAGE]: { label: "Manage Flash Anzan sets", description: "Create and publish independent Flash Anzan sets.", domain: "Flash Anzan", scope: "institute", assignableTo: [Role.ADMIN, Role.TEACHER] },
  [PERMISSIONS.FLASH_ASSIGN]: { label: "Assign Flash Anzan", description: "Assign published sets to authorized groups or students.", domain: "Flash Anzan", scope: "institute", assignableTo: [Role.ADMIN, Role.TEACHER] },
  [PERMISSIONS.FLASH_PRESENT]: { label: "Present Flash Anzan", description: "Play classroom presentations without student attempts.", domain: "Flash Anzan", scope: "institute", assignableTo: [Role.ADMIN, Role.TEACHER] },
  [PERMISSIONS.FLASH_REPORT]: { label: "View Flash Anzan results", description: "View authorized assignment results and independent progress.", domain: "Flash Anzan", scope: "institute", assignableTo: [Role.ADMIN, Role.TEACHER] },
  [PERMISSIONS.FLASH_LEVEL_MANAGE]: { label: "Manage Flash Anzan levels", description: "Configure independent progression and approve eligible promotions.", domain: "Flash Anzan", scope: "institute", assignableTo: [Role.ADMIN, Role.TEACHER] },
  [PERMISSIONS.COACH_LEARN]: { label: "Learn with Smart Coach", description: "Open lessons and submit your own learning evidence.", domain: "Smart Coach", scope: "institute", assignableTo: [Role.STUDENT] },
  [PERMISSIONS.FLASH_START]: { label: "Start Flash Anzan", description: "Start your assigned Flash Anzan attempts.", domain: "Flash Anzan", scope: "institute", assignableTo: [Role.STUDENT] },
  [PERMISSIONS.FLASH_SUBMIT]: { label: "Submit Flash Anzan", description: "Lock your own answers and view your Flash Anzan history.", domain: "Flash Anzan", scope: "institute", assignableTo: [Role.STUDENT] },
  [PERMISSIONS.REPORT_VIEW]: {
    label: "View reports",
    description: "Build filtered class, homework, exam and practice reports.",
    domain: "Analytics",
    scope: "institute",
    assignableTo: [Role.ADMIN, Role.TEACHER],
  },
  [PERMISSIONS.REPORT_EXPORT]: {
    label: "Export reports",
    description:
      "Print reports, save PDF through the browser and download CSV.",
    domain: "Analytics",
    scope: "institute",
    assignableTo: [Role.ADMIN, Role.TEACHER],
  },
  [PERMISSIONS.TEACHER_CREATE]: {
    label: "Create teachers",
    description: "Create teacher accounts inside an institute.",
    domain: "Teachers",
    scope: "institute",
    assignableTo: [Role.ADMIN],
  },
  [PERMISSIONS.TEACHER_DISABLE]: {
    label: "Disable teachers",
    description: "Enable or disable teacher accounts.",
    domain: "Teachers",
    scope: "institute",
    assignableTo: [Role.ADMIN],
  },
  [PERMISSIONS.TEACHER_RESET_PASSWORD]: {
    label: "Reset teacher passwords",
    description: "Set a new password for teacher accounts.",
    domain: "Teachers",
    scope: "institute",
    assignableTo: [Role.ADMIN],
  },
  [PERMISSIONS.TEACHER_PERMISSIONS_MANAGE]: {
    label: "Manage teacher permissions",
    description: "Control teacher capabilities inside the institute.",
    domain: "Teachers",
    scope: "institute",
    assignableTo: [Role.ADMIN],
  },
  [PERMISSIONS.STUDENT_CREATE]: {
    label: "Create students",
    description: "Create student accounts and place them into groups.",
    domain: "Students",
    scope: "institute",
    assignableTo: [Role.ADMIN, Role.TEACHER],
  },
  [PERMISSIONS.STUDENT_DISABLE]: {
    label: "Disable students",
    description: "Enable or disable student accounts.",
    domain: "Students",
    scope: "institute",
    assignableTo: [Role.ADMIN],
  },
  [PERMISSIONS.STUDENT_RESET_PASSWORD]: {
    label: "Reset student passwords",
    description: "Set a new password for student accounts.",
    domain: "Students",
    scope: "institute",
    assignableTo: [Role.ADMIN, Role.TEACHER],
  },
  [PERMISSIONS.STUDENT_ASSIGN_GROUP]: {
    label: "Move students",
    description: "Assign or move students between groups.",
    domain: "Students",
    scope: "institute",
    assignableTo: [Role.ADMIN, Role.TEACHER],
  },
  [PERMISSIONS.STUDENT_ASSIGN_LEVEL]: {
    label: "Assign levels",
    description: "Set a student's current practice level.",
    domain: "Students",
    scope: "institute",
    assignableTo: [Role.ADMIN, Role.TEACHER],
  },
  [PERMISSIONS.STUDENT_ASSIGN_ACADEMIC_LEVEL]: {
    label: "Assign academic levels",
    description: "Set a student's teacher-controlled academic level.",
    domain: "Students",
    scope: "institute",
    assignableTo: [Role.ADMIN, Role.TEACHER],
  },
  [PERMISSIONS.STUDENT_EXPORT]: {
    label: "Export students",
    description: "Download institute student progress reports.",
    domain: "Students",
    scope: "institute",
    assignableTo: [Role.ADMIN],
  },
  [PERMISSIONS.STUDENT_PERMISSIONS_MANAGE]: {
    label: "Manage student permissions",
    description: "Control student capabilities inside the institute.",
    domain: "Students",
    scope: "institute",
    assignableTo: [Role.ADMIN],
  },
  [PERMISSIONS.STUDENT_PRACTICE_START]: {
    label: "Start practice",
    description: "Start standard, review, or challenge practice sessions.",
    domain: "Student access",
    scope: "institute",
    assignableTo: [Role.STUDENT],
  },
  [PERMISSIONS.STUDENT_PRACTICE_SUBMIT]: {
    label: "Submit practice",
    description: "Submit answers for an active practice session.",
    domain: "Student access",
    scope: "institute",
    assignableTo: [Role.STUDENT],
  },
  [PERMISSIONS.STUDENT_EXAM_START]: {
    label: "Start exams",
    description: "Start scheduled exam attempts during an open exam window.",
    domain: "Student access",
    scope: "institute",
    assignableTo: [Role.STUDENT],
  },
  [PERMISSIONS.STUDENT_HOMEWORK_SUBMIT]: {
    label: "Submit homework",
    description: "Upload and submit assigned homework attempts.",
    domain: "Student access",
    scope: "institute",
    assignableTo: [Role.STUDENT],
  },
  [PERMISSIONS.GROUP_MANAGE]: {
    label: "Manage groups",
    description: "Create, update, and delete groups.",
    domain: "Groups",
    scope: "institute",
    assignableTo: [Role.ADMIN, Role.TEACHER],
  },
  [PERMISSIONS.GROUP_ASSIGN_TEACHER]: {
    label: "Assign group teachers",
    description: "Assign or unassign teachers for an institute group.",
    domain: "Groups",
    scope: "institute",
    assignableTo: [Role.ADMIN],
  },
  [PERMISSIONS.GROUP_QUESTION_OVERRIDE]: {
    label: "Override group questions",
    description: "Enable or disable bank questions for a teacher group.",
    domain: "Groups",
    scope: "institute",
    assignableTo: [Role.ADMIN, Role.TEACHER],
  },
  [PERMISSIONS.LEVEL_MANAGE]: {
    label: "Manage levels",
    description: "Create, edit, archive, and restore curriculum levels.",
    domain: "Curriculum",
    scope: "institute",
    assignableTo: [Role.ADMIN],
  },
  [PERMISSIONS.QUESTION_MANAGE]: {
    label: "Manage questions",
    description: "Create, edit, import, reorder, and delete bank questions.",
    domain: "Curriculum",
    scope: "institute",
    assignableTo: [Role.ADMIN],
  },
  [PERMISSIONS.QUESTION_PUBLISH]: {
    label: "Publish questions",
    description: "Publish or unpublish bank questions for live sessions.",
    domain: "Curriculum",
    scope: "institute",
    assignableTo: [Role.ADMIN],
  },
  [PERMISSIONS.CURRICULUM_PUBLISH]: {
    label: "Publish curriculum",
    description: "Start a new active curriculum generation.",
    domain: "Curriculum",
    scope: "institute",
    assignableTo: [Role.ADMIN],
  },
  [PERMISSIONS.EXAM_SCHEDULE]: {
    label: "Schedule exams",
    description: "Schedule timed exams for groups.",
    domain: "Exams",
    scope: "institute",
    assignableTo: [Role.TEACHER],
  },
  [PERMISSIONS.EXAM_CANCEL]: {
    label: "Cancel exams",
    description: "Cancel scheduled exams before attempts exist.",
    domain: "Exams",
    scope: "institute",
    assignableTo: [Role.TEACHER],
  },
  [PERMISSIONS.CLASS_PERFORMANCE_MANAGE]: {
    label: "Manage class performance",
    description: "Record and update date-wise class performance marks.",
    domain: "Groups",
    scope: "institute",
    assignableTo: [Role.TEACHER],
  },
  [PERMISSIONS.HOMEWORK_MANAGE]: {
    label: "Manage homework",
    description: "Schedule, monitor, and review homework for owned students.",
    domain: "Groups",
    scope: "institute",
    assignableTo: [Role.TEACHER],
  },
  [PERMISSIONS.ACADEMIC_LEVEL_MANAGE]: {
    label: "Manage academic levels",
    description: "Create and maintain teacher-controlled academic levels.",
    domain: "Curriculum",
    scope: "institute",
    assignableTo: [Role.ADMIN],
  },
  [PERMISSIONS.INSTITUTE_SETTINGS]: {
    label: "Institute settings",
    description: "Update operational institute settings.",
    domain: "Institute",
    scope: "institute",
    assignableTo: [Role.ADMIN],
  },
  [PERMISSIONS.INSTITUTE_BRANDING]: {
    label: "Institute branding",
    description: "Update institute name, logo, tagline, and primary color.",
    domain: "Institute",
    scope: "institute",
    assignableTo: [Role.ADMIN],
  },
  [PERMISSIONS.ANALYTICS_VIEW]: {
    label: "View analytics",
    description: "View dashboards and performance analytics.",
    domain: "Analytics",
    scope: "institute",
    assignableTo: [Role.ADMIN, Role.TEACHER],
  },
  [PERMISSIONS.ACTIVITY_VIEW]: {
    label: "View activity",
    description: "View audit and activity logs.",
    domain: "Analytics",
    scope: "institute",
    assignableTo: [Role.ADMIN, Role.TEACHER],
  },
  [PERMISSIONS.INSTITUTE_CREATE]: {
    label: "Create institutes",
    description: "Provision new tenant institutes.",
    domain: "Platform",
    scope: "platform",
    assignableTo: [Role.SUPER_ADMIN],
  },
  [PERMISSIONS.INSTITUTE_UPDATE]: {
    label: "Update institutes",
    description: "Update tenant identity and platform-managed branding.",
    domain: "Platform",
    scope: "platform",
    assignableTo: [Role.SUPER_ADMIN],
  },
  [PERMISSIONS.INSTITUTE_TOGGLE_ACTIVE]: {
    label: "Enable or disable institutes",
    description: "Control tenant active state.",
    domain: "Platform",
    scope: "platform",
    assignableTo: [Role.SUPER_ADMIN],
  },
  [PERMISSIONS.ADMIN_CREATE]: {
    label: "Create admins",
    description: "Create institute admin accounts.",
    domain: "Platform",
    scope: "platform",
    assignableTo: [Role.SUPER_ADMIN],
  },
  [PERMISSIONS.ADMIN_DISABLE]: {
    label: "Disable admins",
    description: "Enable or disable institute admin accounts.",
    domain: "Platform",
    scope: "platform",
    assignableTo: [Role.SUPER_ADMIN],
  },
  [PERMISSIONS.ADMIN_RESET_PASSWORD]: {
    label: "Reset admin passwords",
    description: "Set a new password for institute admins.",
    domain: "Platform",
    scope: "platform",
    assignableTo: [Role.SUPER_ADMIN],
  },
  [PERMISSIONS.ADMIN_PERMISSIONS_MANAGE]: {
    label: "Manage admin permissions",
    description: "Control institute admin capabilities.",
    domain: "Platform",
    scope: "platform",
    assignableTo: [Role.SUPER_ADMIN],
  },
} satisfies Record<Permission, PermissionMetadata>;

export const ALL_PERMISSIONS = Object.values(PERMISSIONS) as Permission[];

export function isKnownPermission(value: string): value is Permission {
  return (ALL_PERMISSIONS as string[]).includes(value);
}

export function permissionsByScope(scope: PermissionScope): Permission[] {
  return ALL_PERMISSIONS.filter(
    (permission) => PERMISSION_METADATA[permission].scope === scope,
  );
}

/**
 * Self-service permissions a STUDENT exercises on their own account. These are
 * institute-scoped but are *not* granted to ADMIN by default — an admin manages
 * students, they do not practise or sit exams themselves (see G6).
 */
export const STUDENT_SELF_SERVICE_PERMISSIONS = [
  PERMISSIONS.COACH_LEARN,
  PERMISSIONS.FLASH_START,
  PERMISSIONS.FLASH_SUBMIT,
  PERMISSIONS.STUDENT_PRACTICE_START,
  PERMISSIONS.STUDENT_PRACTICE_SUBMIT,
  PERMISSIONS.STUDENT_EXAM_START,
  PERMISSIONS.STUDENT_HOMEWORK_SUBMIT,
] as const;

export function getRoleDefaultPermissions(role: Role): Set<Permission> {
  switch (role) {
    case Role.SUPER_ADMIN:
      return new Set(permissionsByScope("platform"));
    case Role.ADMIN: {
      // Every institute-scoped permission except the student self-service ones.
      const selfService = new Set<Permission>(STUDENT_SELF_SERVICE_PERMISSIONS);
      return new Set(
        permissionsByScope("institute").filter(
          (permission) => !selfService.has(permission),
        ),
      );
    }
    case Role.TEACHER:
      return new Set([
        PERMISSIONS.FLASH_MANAGE,
        PERMISSIONS.FLASH_ASSIGN,
        PERMISSIONS.FLASH_PRESENT,
        PERMISSIONS.FLASH_REPORT,
        PERMISSIONS.FLASH_LEVEL_MANAGE,
        PERMISSIONS.GROUP_MANAGE,
        PERMISSIONS.GROUP_QUESTION_OVERRIDE,
        PERMISSIONS.CLASS_PERFORMANCE_MANAGE,
        PERMISSIONS.HOMEWORK_MANAGE,
        PERMISSIONS.STUDENT_CREATE,
        PERMISSIONS.STUDENT_ASSIGN_GROUP,
        PERMISSIONS.STUDENT_ASSIGN_LEVEL,
        PERMISSIONS.STUDENT_ASSIGN_ACADEMIC_LEVEL,
        PERMISSIONS.STUDENT_RESET_PASSWORD,
        PERMISSIONS.EXAM_SCHEDULE,
        PERMISSIONS.EXAM_CANCEL,
        PERMISSIONS.ANALYTICS_VIEW,
        PERMISSIONS.REPORT_VIEW,
        PERMISSIONS.REPORT_EXPORT,
        PERMISSIONS.ACTIVITY_VIEW,
      ]);
    case Role.STUDENT:
      return new Set(STUDENT_SELF_SERVICE_PERMISSIONS);
    default:
      return new Set();
  }
}

export type PermissionEffectValue = "ALLOW" | "DENY";

export interface PermissionOverride {
  permission: string;
  effect: PermissionEffectValue;
}

/**
 * Whether a role's default permissions are non-revocable (re-applied after DENY
 * filtering). Only the SUPER_ADMIN platform wildcard is fixed — a Super Admin
 * must never be denied out of their own domain. An ADMIN's institute permissions
 * are intentionally revocable so a Super Admin can tune them (Goal 2 / worked
 * example 3); self-lockout + the role ceiling stop anyone at or below admin from
 * reducing an admin.
 */
function roleDefaultsAreFixed(role: Role): boolean {
  return role === Role.SUPER_ADMIN;
}

export function resolveEffectivePermissions(
  role: Role,
  overrides: PermissionOverride[],
): Set<Permission> {
  const defaults = getRoleDefaultPermissions(role);
  const effective = new Set(defaults);

  // Apply ALLOW grants first, then DENY, so **DENY always wins** regardless of
  // the order entries arrive in — and even if a conflicting ALLOW+DENY pair for
  // the same key ever coexists. (The `@@id([userId, permission])` DB constraint
  // prevents such duplicates today; this keeps the precedence explicit rather
  // than relying on that invariant.)
  for (const override of overrides) {
    if (override.effect === "ALLOW" && isKnownPermission(override.permission)) {
      effective.add(override.permission);
    }
  }
  for (const override of overrides) {
    if (override.effect === "DENY" && isKnownPermission(override.permission)) {
      effective.delete(override.permission);
    }
  }

  if (roleDefaultsAreFixed(role)) {
    for (const permission of defaults) {
      effective.add(permission);
    }
  }

  return effective;
}

export function roleHasPermission(role: Role, permission: Permission): boolean {
  return getRoleDefaultPermissions(role).has(permission);
}
