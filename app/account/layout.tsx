import type { Metadata } from "next";
import type { ReactNode } from "react";

import { instituteTitleMetadata } from "@/lib/institute-metadata";
import { InstituteThemeShell } from "@/components/institute-theme-shell";
import "@/components/student/student-portal.css";
import "@/components/student/v5/student-mobile.css";

/** Per-institute white-label title template for the account area. */
export function generateMetadata(): Promise<Metadata> {
  return instituteTitleMetadata();
}

export default function AccountLayout({ children }: { children: ReactNode }) {
  return <InstituteThemeShell>{children}</InstituteThemeShell>;
}
