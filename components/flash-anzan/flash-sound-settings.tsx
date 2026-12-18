"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCcw, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { saveSoundPolicyAction } from "@/app/flash-anzan/actions";
import {
  defaultSoundPolicy, durationBounds, profiles, readPolicy, soundEvents, soundLabels,
  soundPreset, soundTypes, type SoundEvent, type SoundPolicy, type SoundProfile,
  type SoundSession, type Tone,
} from "@/lib/flash-sound";
import { createFlashAudio, type FlashAudio } from "./flash-audio";

function ProfileSelect({ value, policy, admin, onChange }: {
  value: SoundProfile;
  policy: SoundPolicy;
  admin: boolean;
  onChange: (value: SoundProfile) => void;
}) {
  const changeProfile = admin || policy.overrides.profile;
  return (
    <label className="flash-field min-w-36">
      {admin ? "Default profile" : "Sound profile"}
      <select value={value} disabled={!changeProfile && !policy.overrides.events}
        onChange={event => onChange(event.target.value as SoundProfile)}>
        {profiles.map(profile => <option key={profile}
          disabled={!changeProfile && profile !== policy.profile && profile !== "Custom"}>
          {profile}
        </option>)}
      </select>
    </label>
  );
}

function EventSettings({ policy, session, edit, editPolicy }: {
  policy: SoundPolicy;
  session: SoundSession;
  edit: (key: SoundEvent, patch: Partial<SoundSession["events"][SoundEvent]>) => void;
  editPolicy?: (key: SoundEvent, patch: Partial<SoundPolicy["events"][SoundEvent]>) => void;
}) {
  const audio = useRef<FlashAudio | null>(null);
  const request = useRef(0);
  const [error, setError] = useState("");
  useEffect(() => () => {
    request.current++;
    audio.current?.close();
  }, []);
  async function preview(key: SoundEvent) {
    const token = ++request.current;
    try {
      readPolicy(policy);
    } catch {
      setError("Check the frequency and duration values before previewing.");
      return;
    }
    const engine = audio.current ??= createFlashAudio();
    const activated = await engine.activate();
    if (request.current !== token) return;
    setError(activated ? "" : "Sound preview is unavailable in this browser.");
    if (activated) engine.play({ ...policy.events[key], volume: session.events[key].volume }, 100);
  }
  return (
    <div className="divide-y divide-border">
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {soundEvents.map(key => {
        const row = session.events[key];
        const rule = policy.events[key];
        const [min, max] = durationBounds[key];
        const restricted = !editPolicy && (!policy.enabled || !rule.allowed);
        return <fieldset className="min-w-0 space-y-3 py-3" key={key} aria-label={soundLabels[key]}>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <label className="flex min-h-10 items-center gap-2 font-medium sm:w-44">
              <input type="checkbox" className="size-4 accent-primary" checked={rule.allowed && row.enabled}
                disabled={restricted || !rule.allowed || (!editPolicy && !policy.overrides.events)}
                onChange={e => edit(key, { enabled: e.target.checked })} />
              {soundLabels[key]}
            </label>
            {editPolicy && <label className="flex min-h-10 items-center gap-2">
              <input type="checkbox" checked={rule.allowed} className="size-4 accent-primary"
                onChange={e => editPolicy(key, { allowed: e.target.checked })} />
              Allowed
            </label>}
            {restricted ? <span className="text-muted-foreground">Disabled by admin</span> :
              <label className="flex min-h-10 min-w-0 flex-1 items-center gap-2">
                <span className="sr-only">{soundLabels[key]} volume</span>
                <input type="range" className="w-24 min-w-16 max-w-44 flex-1 accent-primary" min={0}
                  max={editPolicy ? 100 : rule.volume} value={row.volume}
                  disabled={!editPolicy && !policy.overrides.volume}
                  onChange={e => edit(key, { volume: e.target.valueAsNumber })} />
                <span className="w-10 text-end tabular-nums">{row.volume}%</span>
              </label>}
            <Button type="button" size="sm" variant="outline" disabled={restricted || !row.volume}
              aria-label={`Preview ${soundLabels[key]}`} onClick={() => void preview(key)}>
              <Volume2 aria-hidden="true" size={15} /> Preview
            </Button>
          </div>
          {editPolicy && <div className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3">
            <label className="flash-field col-span-2 sm:col-span-1">Sound type
              <select value={rule.type} onChange={e => editPolicy(key, { type: e.target.value as Tone["type"] })}>
                {soundTypes.map(type => <option key={type}>{type}</option>)}
              </select>
            </label>
            <label className="flash-field">Frequency (Hz)
              <input type="number" required min={180} max={1200} value={rule.frequency || ""}
                onChange={e => editPolicy(key, { frequency: Number(e.target.value) })} />
            </label>
            <label className="flash-field">Duration (ms)
              <input type="number" required min={min} max={max} value={rule.duration || ""}
                onChange={e => editPolicy(key, { duration: Number(e.target.value) })} />
            </label>
          </div>}
        </fieldset>;
      })}
    </div>
  );
}

export function AdminSoundSettings({ initial }: { initial: SoundPolicy }) {
  const [policy, setPolicy] = useState(initial);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const session = soundPreset(policy);
  function change(next: SoundPolicy) {
    setMessage("Unsaved changes");
    setPolicy(next);
  }
  function edit(key: SoundEvent, patch: Partial<SoundPolicy["events"][SoundEvent]>) {
    const next = structuredClone(policy);
    if (patch.enabled !== undefined) {
      next.profile = "Custom";
      for (const event of soundEvents) next.events[event].enabled = session.events[event].enabled;
    }
    Object.assign(next.events[key], patch);
    change(next);
  }
  async function save() {
    setPending(true);
    try {
      const result = await saveSoundPolicyAction(readPolicy(policy));
      setMessage(result.ok ? "Institute sound settings saved." : result.error);
    } catch {
      setMessage("Could not save. Check the values and connection, then retry.");
    } finally {
      setPending(false);
    }
  }
  return <details className="flash-panel" id="sound-management">
    <summary className="cursor-pointer text-lg font-semibold">Sound management · {policy.enabled ? policy.profile : "Off"}</summary>
    <form className="mt-4" onSubmit={event => { event.preventDefault(); void save(); }}>
      <fieldset disabled={pending} className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center gap-5">
          <ProfileSelect value={policy.profile} policy={policy} admin onChange={profile => change({ ...policy, profile })} />
          <label className="flex min-h-11 items-center gap-2">
            <input type="checkbox" checked={policy.enabled} onChange={e => change({ ...policy, enabled: e.target.checked })} />
            Enable sound across this institute
          </label>
        </div>
        <fieldset className="flex flex-wrap gap-x-5 text-sm">
          <legend className="font-medium">Teacher overrides</legend>
          {(["profile", "events", "volume"] as const).map(right =>
            <label key={right} className="flex min-h-10 items-center gap-2 capitalize">
              <input type="checkbox" checked={policy.overrides[right]}
                onChange={e => change({ ...policy, overrides: { ...policy.overrides, [right]: e.target.checked } })} />
              {right}
            </label>)}
        </fieldset>
        <p className="text-sm text-muted-foreground">Select a sound for the default profile. Clear Allowed to block it in every session. Each volume is also the teacher’s maximum.</p>
        <EventSettings policy={policy} session={session} edit={edit} editPolicy={edit} />
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit">{pending ? "Saving…" : "Save sound settings"}</Button>
          <Button type="button" variant="outline" onClick={() => change(defaultSoundPolicy)}>Restore defaults</Button>
          <span role="status" className="text-sm">{message}</span>
        </div>
      </fieldset>
    </form>
  </details>;
}

export function SessionSoundSettings({ policy, session, change }: {
  policy: SoundPolicy;
  session: SoundSession | null;
  change: (value: SoundSession) => void;
}) {
  const rights = policy.overrides;
  const locked = Object.entries(rights).filter(([, allowed]) => !allowed).map(([name]) => name);
  return <details className="rounded-xl border border-border p-3">
    <summary className="cursor-pointer font-medium">Sound settings · {policy.enabled ? session?.profile ?? "Legacy" : "Off"}</summary>
    {!policy.enabled ? <p className="mt-3 text-sm">Sound is disabled by your institute.</p> :
      <div className="mt-3 space-y-3">
        {locked.length > 0 && <p className="text-sm text-muted-foreground">Managed by admin · {locked.join(", ")}</p>}
        <div className="flex flex-wrap items-end gap-3">
          {session && <ProfileSelect admin={false} policy={policy} value={session.profile}
            onChange={profile => change(soundPreset(policy, profile))} />}
          <Button type="button" variant="outline" onClick={() => change(soundPreset(policy))}>
            <RotateCcw size={14} aria-hidden="true" /> Restore admin defaults
          </Button>
        </div>
        {!session ? <p className="text-sm">This older set uses the original Ready alert setting. Restore admin defaults to configure new sounds.</p> :
          <EventSettings policy={policy} session={session} edit={(key, patch) => {
            change({ profile: patch.enabled === undefined ? session.profile : "Custom",
              events: { ...session.events, [key]: { ...session.events[key], ...patch } } });
          }} />}
      </div>}
  </details>;
}
