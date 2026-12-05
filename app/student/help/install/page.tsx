import type { Metadata } from "next";

import { loadStudentPageContext } from "@/server/student-page";
import { StudentPageShell } from "@/components/student/student-page-shell";
import { InstallGuidePage } from "@/components/pwa/install-guide-page";
import { APP_NAME } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Install app",
};

/** Permanent student install guide — reopenable from Account or nav. */
export default async function StudentInstallHelpPage() {
  const { student, institute } = await loadStudentPageContext();

  return (
    <StudentPageShell user={student} institute={institute} title="Get the app">
      <InstallGuidePage appName={institute?.name ?? APP_NAME} />
    </StudentPageShell>
  );
}
