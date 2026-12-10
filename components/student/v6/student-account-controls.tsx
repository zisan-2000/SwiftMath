"use client";

import { LogOut, Monitor, Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { useUserSignOut } from "@/components/nav/user-menu";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const subscribe = () => () => {};
const themes = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
  { value: "system", label: "System", Icon: Monitor },
];

export function StudentAppearance() {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  return (
    <fieldset className="v6-theme-choices" disabled={!mounted}>
      <legend className="sr-only">Color theme</legend>
      {themes.map(({ value, label, Icon }) => (
        <label key={value} data-theme-preview={value}>
          <input type="radio" name="student-theme" value={value} checked={(mounted ? theme ?? "system" : "system") === value}
            onChange={() => setTheme(value)} />
          <span className="v6-theme-sample" aria-hidden="true"><Icon /><i /></span>
          <span>{label}</span>
        </label>
      ))}
    </fieldset>
  );
}

export function StudentSignOut() {
  const { busy, handleSignOut } = useUserSignOut("STUDENT");
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" className="v6-sign-out"><LogOut aria-hidden="true" /> Sign out</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Sign out of your account?</DialogTitle>
          <DialogDescription>You’ll need to sign in again to access your learning space.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild><Button type="button" variant="outline" disabled={busy}>Stay signed in</Button></DialogClose>
          <Button type="button" disabled={busy} onClick={() => void handleSignOut()}>{busy ? "Signing out…" : "Sign out"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
