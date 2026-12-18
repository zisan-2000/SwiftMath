import Link from "next/link";

import { PlatformLogo } from "@/components/brand/platform-logo";
import { APP_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { roleHomePath } from "@/lib/roles";
import type { Role } from "@/lib/generated/prisma/enums";

/**
 * The brand mark: an institute-supplied logo (white-label) when set, otherwise
 * the default platform glyph. Kept as a small square so it sits cleanly in the
 * sidebar and mobile header.
 */
function BrandMark({ logoUrl }: { logoUrl?: string | null }) {
  if (logoUrl) {
    return (
      // Arbitrary tenant-supplied host, so plain <img> (next/image needs
      // configured domains). Decorative — the institute name labels it.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={logoUrl}
        alt=""
        className="h-9 w-9 shrink-0 rounded-lg border border-border object-contain"
      />
    );
  }
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-white shadow-sm">
      <PlatformLogo variant="mark" alt="" className="h-8 w-8" sizes="32px" />
    </span>
  );
}

/**
 * Institute wordmark + product badge. Links back to the role's dashboard. The
 * institute name is the prominent (white-label) line; the platform name sits
 * underneath as a small caption.
 */
export function Brand({
  instituteName,
  role,
  logoUrl,
  pageTitle,
  className,
  onNavigate,
}: {
  instituteName: string;
  role: Role;
  /** Optional white-label logo URL; falls back to the platform glyph. */
  logoUrl?: string | null;
  pageTitle?: string;
  className?: string;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href={roleHomePath(role)}
      onNavigate={onNavigate}
      aria-label={role === "TEACHER" ? `${instituteName} ${APP_NAME}` : undefined}
      className={cn(
        "flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      <BrandMark logoUrl={logoUrl} />
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold leading-tight text-foreground">
          {instituteName}
        </span>
        <span className="block text-xs leading-tight text-muted-foreground">
          {pageTitle ?? APP_NAME}
          {role === "STUDENT" && <span className="sr-only"> Go to home</span>}
        </span>
      </span>
    </Link>
  );
}
