import { FlashError, integer } from "./flash-anzan";

export const soundLabels = {
  start: "Session start", countdown: "Countdown", ready: "Question ready",
  number: "Number flash", answer: "Answer time", submit: "Answer submit",
  correct: "Correct answer", incorrect: "Incorrect answer",
  complete: "Session complete", achievement: "Achievement",
};
export type SoundEvent = keyof typeof soundLabels;
export const soundEvents = Object.keys(soundLabels) as SoundEvent[];
export const soundTypes = ["Chime", "Pop", "Tick", "Rise", "Welcome", "Celebrate", "Reward"] as const;
export const profiles = ["Focus", "Fun", "Exam", "Silent", "Custom"] as const;
export type SoundProfile = typeof profiles[number];
type EventMap<T> = Record<SoundEvent, T>;
type Level = { enabled: boolean; volume: number };
export type Tone = { type: typeof soundTypes[number]; frequency: number; duration: number };
export type SoundSession = { profile: SoundProfile; events: EventMap<Level> };
export type SoundPolicy = {
  enabled: boolean;
  profile: SoundProfile;
  overrides: { profile: boolean; events: boolean; volume: boolean };
  events: EventMap<Level & Tone & { allowed: boolean }>;
};
export type SoundMix = EventMap<Level & Tone>;
export type PersonalSound = { muted: boolean; volume: number };

function mapEvents<T>(get: (event: SoundEvent) => T): EventMap<T> {
  return Object.fromEntries(soundEvents.map(key => [key, get(key)])) as EventMap<T>;
}

const presets: Record<Exclude<SoundProfile, "Custom">, SoundEvent[]> = {
  Focus: ["ready", "number", "answer", "complete"],
  Fun: ["start", "countdown", "ready", "number", "answer", "submit", "correct", "complete", "achievement"],
  Exam: ["ready", "answer"],
  Silent: [],
};

function tone(type: Tone["type"], frequency: number, duration: number, volume: number) {
  return { type, frequency, duration, volume };
}
const defaults = {
  start: tone("Welcome", 392, 480, 40),
  countdown: tone("Tick", 530, 60, 28),
  ready: tone("Rise", 660, 200, 80),
  number: tone("Pop", 650, 40, 20),
  answer: tone("Chime", 554, 130, 48),
  submit: tone("Tick", 720, 55, 32),
  correct: tone("Welcome", 523, 320, 52),
  incorrect: tone("Chime", 392, 180, 38),
  complete: tone("Celebrate", 440, 900, 55),
  achievement: tone("Reward", 523, 650, 60),
};
export const durationBounds: EventMap<[number, number]> = {
  start: [400, 600], countdown: [40, 90], ready: [150, 200], number: [20, 60],
  answer: [100, 150], submit: [40, 80], correct: [250, 400], incorrect: [150, 200],
  complete: [700, 1200], achievement: [500, 800],
};
export const defaultSoundPolicy: SoundPolicy = {
  enabled: true, profile: "Focus", overrides: { profile: true, events: true, volume: true },
  events: mapEvents(key => ({ ...defaults[key], allowed: true, enabled: presets.Focus.includes(key) })),
};

function object(value: unknown, keys: readonly string[]) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      Object.keys(value).length !== keys.length || keys.some(key => !Object.hasOwn(value, key)))
    throw new FlashError("Invalid sound settings. Reload and check your changes.");
  return value as Record<string, unknown>;
}
function flag(value: unknown) {
  if (typeof value !== "boolean") throw new FlashError("Invalid sound switch.");
  return value;
}
function choice<T extends string>(value: unknown, choices: readonly T[]) {
  if (!choices.includes(value as T)) throw new FlashError("Invalid sound selection.");
  return value as T;
}
function level(value: Record<string, unknown>) {
  return { enabled: flag(value.enabled), volume: integer(value.volume, 0, 100, "Volume") };
}

export function readPreference(input: unknown): PersonalSound {
  const data = object(input, ["muted", "volume"]);
  return { muted: flag(data.muted), volume: integer(data.volume, 0, 100, "Volume") };
}

export function readPolicy(input: unknown): SoundPolicy {
  const data = object(input, ["enabled", "profile", "overrides", "events"]);
  const overrides = object(data.overrides, ["profile", "events", "volume"]);
  const events = object(data.events, soundEvents);
  return {
    enabled: flag(data.enabled), profile: choice(data.profile, profiles),
    overrides: { profile: flag(overrides.profile), events: flag(overrides.events), volume: flag(overrides.volume) },
    events: mapEvents(key => {
      const row = object(events[key], ["allowed", "enabled", "volume", "type", "frequency", "duration"]);
      const [min, max] = durationBounds[key];
      return {
        ...level(row), allowed: flag(row.allowed), type: choice(row.type, soundTypes),
        frequency: integer(row.frequency, 180, 1200, "Frequency"),
        duration: integer(row.duration, min, max, "Duration"),
      };
    }),
  };
}

export function readSession(input: unknown): SoundSession {
  const data = object(input, ["profile", "events"]);
  const events = object(data.events, soundEvents);
  return {
    profile: choice(data.profile, profiles),
    events: mapEvents(key => level(object(events[key], ["enabled", "volume"]))),
  };
}

export function soundPreset(policy: SoundPolicy, profile = policy.profile): SoundSession {
  return {
    profile,
    events: mapEvents(key => ({
      enabled: policy.events[key].allowed && (profile === "Custom" ? policy.events[key].enabled : presets[profile].includes(key)),
      volume: policy.events[key].volume,
    })),
  };
}

// Reapply current restrictions even to an assignment saved under an older policy.
export function constrainSession(policy: SoundPolicy, requested: SoundSession): SoundSession {
  const rights = policy.overrides;
  const profile = rights.profile || (rights.events && requested.profile === "Custom") ? requested.profile : policy.profile;
  const preset = soundPreset(policy, profile);
  return {
    profile,
    events: mapEvents(key => {
      const row = requested.events[key];
      const enabled = profile === "Custom" && rights.events ? row.enabled : preset.events[key].enabled;
      const max = policy.events[key].volume;
      return { enabled: policy.events[key].allowed && enabled, volume: rights.volume ? Math.min(max, row.volume) : max };
    }),
  };
}

export function validateSession(policy: SoundPolicy, input: unknown) {
  const requested = readSession(input);
  const safe = constrainSession(policy, requested);
  if (JSON.stringify(safe) !== JSON.stringify(requested))
    throw new FlashError("Sound settings exceed your institute’s permissions. Restore admin defaults or reload.");
  return safe;
}

export function resolveMix(policy: SoundPolicy, session: SoundSession | null, soundEnabled = true): SoundMix {
  const safe = session && constrainSession(policy, session);
  return mapEvents(key => {
    const { type, frequency, duration, allowed, volume } = policy.events[key];
    const selected = safe?.events[key] ?? { enabled: key === "ready", volume };
    return { type, frequency, duration, volume: selected.volume,
      enabled: policy.enabled && soundEnabled && allowed && selected.enabled };
  });
}
export const legacyMix = resolveMix(defaultSoundPolicy, null);
