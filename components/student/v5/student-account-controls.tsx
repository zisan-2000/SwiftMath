"use client";

import { LogOut } from "lucide-react";
import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { useUserSignOut } from "@/components/nav/user-menu";
import { Button } from "@/components/ui/button";

const subscribe = () => () => {};

export function StudentAppearance() {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  return (
    <label className="sv-settings-row">
      Color theme
      <select value={mounted ? theme ?? "system" : "system"} onChange={event => setTheme(event.target.value)}>
        <option value="system">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
    </label>
  );
}

export function StudentSignOut() {
  const { busy, handleSignOut } = useUserSignOut("STUDENT");
  return (
    <Button type="button" variant="outline" disabled={busy} onClick={() => void handleSignOut()}>
      <LogOut aria-hidden="true" /> {busy ? "Signing out…" : "Sign out"}
    </Button>
  );
}
