import { describe, expect, it } from "vitest";
import {
  defaultSoundPolicy as policy, legacyMix, readPolicy, readPreference, resolveMix,
  soundEvents, soundPreset, validateSession, type SoundProfile,
} from "./flash-sound";

describe("Flash sound settings", () => {
  it.each<[SoundProfile, string[]]>([
    ["Focus", ["ready", "number", "answer", "complete"]],
    ["Fun", soundEvents.filter(key => key !== "incorrect")],
    ["Exam", ["ready", "answer"]],
    ["Silent", []],
  ])("resolves %s and keeps preset values server-controlled", (profile, events) => {
    const session = soundPreset(policy, profile);
    const mix = resolveMix(policy, validateSession(policy, session));
    expect(soundEvents.filter(key => mix[key].enabled)).toEqual(events);
    session.events.number.enabled = !session.events.number.enabled;
    expect(() => validateSession(policy, session)).toThrow();
  });

  it("preserves old READY-only sessions and applies institute mute", () => {
    expect(soundEvents.filter(key => legacyMix[key].enabled)).toEqual(["ready"]);
    expect(legacyMix.ready).toMatchObject({ frequency: 660, duration: 200 });
    expect(resolveMix(policy, null, false).ready.enabled).toBe(false);
    expect(resolveMix({ ...policy, enabled: false }, null).ready.enabled).toBe(false);
    expect(policy.events.number.volume).toBe(policy.events.ready.volume / 4);
  });

  it("allows custom controls within caps and rejects a bypass of each admin lock", () => {
    const session = soundPreset(policy, "Custom");
    session.events.number.volume = 5;
    session.events.number.enabled = false;
    expect(validateSession(policy, session)).toEqual(session);
    const restricted = structuredClone(policy);
    restricted.overrides.volume = false;
    expect(() => validateSession(restricted, session)).toThrow();
    restricted.overrides.events = false;
    restricted.overrides.volume = true;
    expect(() => validateSession(restricted, session)).toThrow();
    restricted.overrides.profile = false;
    expect(() => validateSession(restricted, soundPreset(policy, "Fun"))).toThrow();
    const edited = soundPreset(policy, "Custom");
    edited.events.number.volume = 21;
    expect(() => validateSession(policy, edited)).toThrow();
    restricted.events.ready.allowed = false;
    expect(resolveMix(restricted, session).ready.enabled).toBe(false);
  });

  it("rejects malformed audio and personal settings", () => {
    expect(readPolicy(policy)).toEqual(policy);
    for (const patch of [{ type: "Unknown" }, { duration: 61 }, { frequency: NaN }, { volume: -1 }, { enabled: 1 }]) {
      const altered = structuredClone(policy);
      Object.assign(altered.events.number, patch);
      expect(() => readPolicy(altered)).toThrow();
    }
    expect(() => readPreference({ muted: true, volume: 150 })).toThrow();
    expect(() => readPreference({ muted: false, volume: 25, profile: "Fun" })).toThrow();
  });
  it("reapplies a stricter current policy to an earlier Fun snapshot without changing the snapshot", () => {
    const saved = soundPreset(policy, "Fun");
    const current = structuredClone(policy);
    current.events.number.allowed = false;
    current.events.ready.volume = 12;
    expect(resolveMix(current, saved).number.enabled).toBe(false);
    expect(resolveMix(current, saved).ready.volume).toBe(12);
    current.overrides.profile = false;
    expect(resolveMix(current, saved).achievement.enabled).toBe(false);
    current.enabled = false;
    expect(Object.values(resolveMix(current, saved)).every(event => !event.enabled)).toBe(true);
    expect(saved).toEqual(soundPreset(policy, "Fun"));
  });
});
