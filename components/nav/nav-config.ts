import {
  Bell,
  Boxes,
  Brain,
  Building2,
  ClipboardCheck,
  GraduationCap,
  Home,
  LayoutDashboard,
  Layers,
  ScrollText,
  BookMarked,
  Settings,
  Smartphone,
  Trophy,
  Users,
  type LucideIcon,
} from "lucide-react";

import type { Role } from "@/lib/generated/prisma/enums";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

/**
 * Primary navigation, one list per role. The shell renders this in the desktop
 * sidebar and the mobile drawer. Account settings + sign-out live in the user
 * menu, not here, so this stays focused on the role's working areas.
 */
export const NAV_ITEMS: Record<Role, NavItem[]> = {
  SUPER_ADMIN: [
    { href: "/super", label: "Dashboard", icon: LayoutDashboard },
    { href: "/super/institutes", label: "Institutes", icon: Building2 },
    { href: "/super/notifications", label: "Notifications", icon: Bell },
  ],
  ADMIN: [
    { href: "/admin/flash-anzan", label: "Flash Anzan", icon: Brain },
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/teachers", label: "Teachers", icon: Users },
    { href: "/admin/students", label: "Students", icon: GraduationCap },
    { href: "/admin/groups", label: "Groups", icon: Boxes },
    { href: "/admin/levels", label: "Practice Sub-levels", icon: Layers },
    {
      href: "/admin/academic-levels",
      label: "Academic Levels",
      icon: BookMarked,
    },
    { href: "/admin/notifications", label: "Notifications", icon: Bell },
    { href: "/admin/activity", label: "Activity", icon: ScrollText },
    { href: "/admin/reports", label: "Reports", icon: ScrollText },
    { href: "/admin/settings", label: "Settings", icon: Settings },
  ],
  TEACHER: [
    { href: "/teacher/flash-anzan", label: "Flash Anzan", icon: Brain },
    { href: "/teacher", label: "Dashboard", icon: LayoutDashboard },
    { href: "/teacher/students", label: "Students", icon: GraduationCap },
    { href: "/teacher/exams", label: "Exams", icon: ClipboardCheck },
    { href: "/teacher/homework", label: "Homework", icon: BookMarked },
    { href: "/teacher/groups", label: "Groups", icon: Boxes },
    { href: "/teacher/ranking", label: "Ranking", icon: Trophy },
    { href: "/teacher/notifications", label: "Notifications", icon: Bell },
    { href: "/teacher/activity", label: "Activity", icon: ScrollText },
    { href: "/teacher/reports", label: "Reports", icon: ScrollText },
  ],
  STUDENT: [
    { href: "/student", label: "Home", icon: Home },
    { href: "/student/practice", label: "Practice", icon: Layers },
    { href: "/student/flash-anzan", label: "Flash Anzan", icon: Brain },
    { href: "/student/homework", label: "Homework", icon: BookMarked },
    { href: "/student/ranking", label: "Ranking", icon: Trophy },
    { href: "/student/notifications", label: "Notifications", icon: Bell },
    { href: "/student/help/install", label: "Get the app", icon: Smartphone },
  ],
};

/**
 * Resolve which nav item should be highlighted for the current path. Uses
 * longest-prefix matching so `/admin/teachers` highlights "Teachers" rather
 * than the "/admin" dashboard root.
 */
export function getActiveHref(
  items: NavItem[],
  pathname: string,
): string | null {
  const matches = items.filter(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
  if (matches.length === 0) return null;
  return matches.reduce((best, item) =>
    item.href.length > best.href.length ? item : best,
  ).href;
}
