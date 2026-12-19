// Shared institute branding fetch for authenticated area page loaders.

import "server-only";

import { policy } from "@/lib/smart-coach/progress";
import { cache } from "react";

import { prisma } from "@/lib/prisma";

export interface InstituteBranding {
  name: string;
  logoUrl: string | null;
  coachEnabled?: boolean;
}

/** White-label institute row for AppShell chrome. */
export const loadInstituteBranding = cache(
  async (instituteId: string): Promise<InstituteBranding | null> => {
    const row = await prisma.institute.findUnique({
      where: { id: instituteId },
      select: { name: true, logoUrl: true, coachPolicy: true },
    });
    return row && { name: row.name, logoUrl: row.logoUrl, coachEnabled: policy(row.coachPolicy).enabled };
  },
);
