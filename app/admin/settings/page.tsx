import type { Metadata } from "next";
import { GitBranch, Settings } from "lucide-react";

import {
  getActiveCurriculumVersion,
  listCurriculumVersions,
} from "@/server/curriculum-version";
import { getInstituteBranding } from "@/server/admin";
import { loadAdminPageContext } from "@/server/admin-page";
import { AdminPageShell } from "@/components/admin/admin-page-shell";
import { InstituteSettingsForm } from "@/components/admin/institute-settings-form";
import { CurriculumVersionPanel } from "@/components/admin/curriculum-version-panel";
import { ShareInstallPanelLoader } from "@/components/pwa/share-install-panel-loader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PERMISSIONS } from "@/lib/permissions";
import { can } from "@/server/permissions";

export const metadata: Metadata = {
  title: "Settings",
};

export default async function AdminSettingsPage() {
  const { admin, institute: branding } = await loadAdminPageContext();

  const [institute, activeVersion, history, canBrand, canPublish, canConfigure] = await Promise.all([
    getInstituteBranding(admin),
    getActiveCurriculumVersion(admin.instituteId),
    listCurriculumVersions(admin),
    can(admin, PERMISSIONS.INSTITUTE_BRANDING),
    can(admin, PERMISSIONS.CURRICULUM_PUBLISH),
    can(admin, PERMISSIONS.INSTITUTE_SETTINGS),
  ]);

  if (!institute || !activeVersion) {
    throw new Error("Institute not found.");
  }

  return (
    <AdminPageShell
      user={admin}
      institute={branding}
      title="Institute settings"
      subtitle="Manage institute branding, the live question bank and app installation."
    >
      <nav aria-label="Settings sections" className="mb-4 flex flex-wrap gap-2">
        <Button asChild variant="outline"><a href="#institute-branding">Branding</a></Button>
        <Button asChild variant="outline"><a href="#curriculum-generation">Curriculum</a></Button>
        <Button asChild variant="outline"><a href="#install-and-share">Install &amp; share</a></Button>
        {canConfigure && <Button asChild variant="outline"><a href="/admin/smart-coach">Smart Abacus Coach</a></Button>}
      </nav>
      <div className="admin-settings-grid grid items-start gap-4 xl:grid-cols-2">
      <Card id="institute-branding" className="min-w-0 scroll-mt-24">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Settings className="size-4" aria-hidden />
            Institute branding
          </CardTitle>
        </CardHeader>
        <CardContent>
          {canBrand ? <InstituteSettingsForm institute={institute} /> : (
            <dl className="grid gap-3 text-sm">
              <div><dt className="text-muted-foreground">Institute name</dt><dd>{institute.name}</dd></div>
              <div><dt className="text-muted-foreground">Slug</dt><dd>{institute.slug}</dd></div>
            </dl>
          )}
        </CardContent>
      </Card>

      <Card id="curriculum-generation" className="min-w-0 scroll-mt-24">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <GitBranch className="size-4" aria-hidden />
            Curriculum versioning
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Control which question-bank generation is live for new practice and
            exams.
          </p>
        </CardHeader>
        <CardContent>
          <CurriculumVersionPanel
            canPublish={canPublish}
            active={{
              versionNumber: activeVersion.versionNumber,
              label: activeVersion.label,
              publishedAt: activeVersion.publishedAt,
              liveQuestionCount: activeVersion._count.levelQuestions,
            }}
            history={history.map((row) => ({
              versionNumber: row.versionNumber,
              label: row.label,
              publishedAt: row.publishedAt,
              questionCount: row._count.levelQuestions,
            }))}
          />
        </CardContent>
      </Card>

      <section id="install-and-share" className="min-w-0 scroll-mt-24 space-y-3 xl:col-span-2" aria-labelledby="install-and-share-title">
        <h2 id="install-and-share-title" className="text-base font-semibold">Install &amp; share</h2>
        <ShareInstallPanelLoader appName={institute.name} />
      </section>
      </div>
    </AdminPageShell>
  );
}
