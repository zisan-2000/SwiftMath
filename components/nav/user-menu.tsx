"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronDown, LogOut, Moon, Smartphone, Sun, User as UserIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";

import { signOut } from "@/lib/auth-client";
import { clearPracticeDrafts } from "@/lib/student-practice-draft";
import { cn } from "@/lib/utils";
import type { Role } from "@/lib/generated/prisma/enums";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/** First letters of the first and last word, e.g. "Anwar Hossain" → "AH". */
function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase();
}

export function useUserSignOut(role: Role) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleSignOut() {
    setBusy(true);
    try {
      const result = await signOut();
      if (result.error) throw new Error("Sign out failed");
    } catch {
      setBusy(false);
      toast.error("Couldn’t sign out. Check your connection and try again.");
      return;
    }
    if (role === "STUDENT") {
      try {
        clearPracticeDrafts(sessionStorage);
      } catch {
        // Storage can be blocked.
      }
    }
    router.replace("/login");
    router.refresh();
  }
  return { busy, handleSignOut };
}

/** Shared account menu with the Student workspace’s additional shortcuts. */
export function UserMenu({
  user,
  student = false,
  compact = false,
  container,
}: {
  user: { name: string; role: Role };
  student?: boolean;
  compact?: boolean;
  container?: HTMLElement | null;
}) {
  const { busy, handleSignOut } = useUserSignOut(user.role);
  const { resolvedTheme, setTheme } = useTheme();
  const dark = resolvedTheme === "dark";
  const admin = user.role === "ADMIN";

  return (
    <DropdownMenu modal={!student}>
      <DropdownMenuTrigger
        disabled={busy}
        aria-label={admin || student ? undefined : compact ? `${initials(user.name)} ${user.name} ${user.role.toLowerCase()} account menu` : `Account menu for ${user.name}`}
        data-compact-account={compact || undefined}
        className={cn(
          "flex min-h-9 items-center gap-2 rounded-full py-1 pl-1 pr-2 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60 sm:rounded-xl sm:py-1.5 sm:pl-2 sm:pr-3",
          student && "atelier-profile-trigger",
        )}
      >
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground" aria-hidden={!student}>
          {initials(user.name)}
        </span>
        {admin && <span className="sr-only sm:hidden">Account menu for {user.name}</span>}
        <span className="hidden min-w-0 sm:block">
          <span className="block max-w-[10rem] truncate text-sm font-medium leading-tight text-foreground">
            {user.name}
          </span>
          <span className="block text-xs uppercase leading-tight tracking-wide text-muted-foreground">
            {user.role}
          </span>
        </span>
        {student && <span className="sr-only">Account menu<span className="md:hidden"> for {user.name}</span></span>}
        <ChevronDown className="hidden h-4 w-4 text-muted-foreground sm:block" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={student ? 8 : undefined} collisionPadding={student ? 12 : undefined} container={container} className={student ? "atelier-profile-menu" : "w-56"}>
        <DropdownMenuLabel>
          <span className={cn("block text-sm font-medium text-foreground", student ? "wrap-anywhere" : "truncate")}>
            {user.name}
          </span>
          <span className="block text-xs font-normal uppercase tracking-wide text-muted-foreground">
            {user.role}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/account">
            <UserIcon className="h-4 w-4" />
            Account settings
          </Link>
        </DropdownMenuItem>
        {student && <>
          <DropdownMenuItem onSelect={() => setTheme(dark ? "light" : "dark")}>
            {dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
            {dark ? "Use light theme" : "Use dark theme"}
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/student/help/install"><Smartphone aria-hidden="true" />Get the app</Link>
          </DropdownMenuItem>
        </>}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={(event) => {
            event.preventDefault();
            void handleSignOut();
          }}
          className="text-destructive focus:bg-destructive/10 focus:text-destructive"
        >
          <LogOut className="h-4 w-4" />
          {busy ? "Signing out…" : "Sign out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
