"use client";

import { useSyncExternalStore } from "react";
import { BellRing, Volume2, VolumeX } from "lucide-react";

import {
  DEFAULT_NOTIFICATION_SOUND_ENABLED,
  NOTIFICATION_SOUND_ENABLED_STORAGE_KEY,
  playNotificationChime,
  readNotificationSoundEnabled,
  writeNotificationSoundEnabled,
} from "@/lib/notification-sound";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

const soundPreferenceChange = new EventTarget();

function subscribeToSoundPreference(callback: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key === null || event.key === NOTIFICATION_SOUND_ENABLED_STORAGE_KEY) callback();
  }

  window.addEventListener("storage", onStorage);
  soundPreferenceChange.addEventListener("change", callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    soundPreferenceChange.removeEventListener("change", callback);
  };
}

export function NotificationSoundPanel({ student = false }: { student?: boolean } = {}) {
  const enabled = useSyncExternalStore(
    subscribeToSoundPreference,
    readNotificationSoundEnabled,
    () => DEFAULT_NOTIFICATION_SOUND_ENABLED,
  );

  function handleToggle() {
    writeNotificationSoundEnabled(!enabled);
    soundPreferenceChange.dispatchEvent(new Event("change"));
  }

  async function handlePreview() {
    await playNotificationChime();
  }

  return (
    <div className={student ? "flex flex-wrap items-start justify-between gap-4" : "flex items-start justify-between gap-4"}>
      <div className="min-w-0">
        <Label className="font-medium text-foreground">Notification sound</Label>
        <p className="mt-1 text-sm text-muted-foreground">
          Play a short chime when an important alert arrives while this tab is
          open. No continuous ringing.
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handlePreview}
          disabled={!enabled}
          aria-label="Preview notification sound"
        >
          <BellRing className="h-4 w-4" />
          Preview
        </Button>
        <Button
          type="button"
          variant={enabled ? "default" : "outline"}
          size="sm"
          onClick={handleToggle}
          aria-pressed={enabled}
          aria-label={
            student ? `Notification sound ${enabled ? "on" : "muted"}` : enabled
              ? "Mute notification sound for this browser"
              : "Enable notification sound for this browser"
          }
        >
          {enabled ? (
            <Volume2 className="h-4 w-4" />
          ) : (
            <VolumeX className="h-4 w-4" />
          )}
          {enabled ? "On" : "Muted"}
        </Button>
      </div>
    </div>
  );
}
