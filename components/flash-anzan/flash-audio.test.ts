import { describe, expect, it, vi } from "vitest";
import { createFlashAudio, createSoundController } from "./flash-audio";
import { defaultSoundPolicy, resolveMix, soundPreset } from "@/lib/flash-sound";
import { flashWindowFrame, flashWindows } from "@/lib/flash-anzan";

function setup() {
  const controller = createSoundController();
  const audio = { ...createFlashAudio(), ready: () => true, play: vi.fn(), stop: vi.fn() };
  const windows = flashWindows({
    soundEnabled: true, name: "Test", numberIntervalMs: 200, answerDurationMs: 2000,
    questionGapMs: 1000, answerMode: "EACH", questions: [{ terms: [4, 4, -4] }, { terms: [-1, 1] }],
  });
  const settings = soundPreset(defaultSoundPolicy, "Custom");
  for (const row of Object.values(settings.events)) row.enabled = true;
  const mix = resolveMix(defaultSoundPolicy, settings);
  function frame(time: number, volume = 70, feedback?: boolean) {
    const visual = flashWindowFrame(windows, time);
    controller.frame(audio, mix, volume, windows, visual, time, true, feedback);
  }
  const played = () => audio.play.mock.calls.map(([tone]) => tone);
  return { audio, controller, played, frame, mix };
}

describe("Flash sound lifecycle", () => {
  it("reserves the welcome beat, deduplicates countdown and ready, and suppresses stale cues", () => {
    const { frame, played, mix } = setup();
    for (const time of [0, 15, 1000, 1016, 2000, 2200, 2450, 2999]) frame(time);
    expect(played()).toEqual([mix.start, mix.countdown, mix.countdown, mix.ready]);
    const lagged = setup();
    lagged.frame(2950);
    lagged.frame(3190);
    lagged.frame(3400);
    expect(lagged.played()).toEqual([lagged.mix.number]);
    expect(lagged.audio.play).toHaveBeenLastCalledWith(lagged.mix.number, 70, 60);
  });
  it("does not queue missed numbers after mute, a blank, or a late frame", () => {
    const { frame, played, mix, audio } = setup();
    frame(3000, 0);
    frame(3030);
    frame(3130);
    frame(3325);
    expect(played()).toEqual([]);
    frame(3400);
    frame(3400);
    expect(played()).toEqual([mix.number]);
    expect(audio.stop).toHaveBeenCalled();
  });
  it("submits once and only sounds official feedback while there is room", () => {
    const { controller, audio, frame, played, mix } = setup();
    frame(3600);
    controller.submitted(audio, mix, 100, 0);
    controller.submitted(audio, mix, 100, 0);
    frame(3900, 100, false);
    frame(4000, 100, false);
    frame(5600, 100, false);
    expect(played()).toEqual([mix.answer, mix.submit, mix.incorrect]);
    const late = setup();
    late.frame(5700, 100, true);
    expect(late.played()).toEqual([]);
  });
  it.each([true, false])("selects a single saved-result sound for qualification %s", qualified => {
    const { controller, audio, played, mix } = setup();
    controller.finish(audio, mix, 100, { status: "INTERRUPTED", qualified });
    expect(played()).toEqual([]);
    for (let i = 0; i < 2; i++) controller.finish(audio, mix, 100, { status: "COMPLETED", qualified });
    expect(played()).toEqual([qualified ? mix.achievement : mix.complete]);
  });
  it("falls back to silence when audio is unavailable", async () => {
    const audio = createFlashAudio();
    expect(await audio.activate()).toBe(false);
    expect(() => audio.play(defaultSoundPolicy.events.ready, 100)).not.toThrow();
    expect(audio.playing()).toBe(false);
    audio.close();
  });
  it("tolerates a failed oscillator and releases the previous node on replacement and close", async () => {
    const disconnect = vi.fn();
    const stop = vi.fn();
    const close = vi.fn(async () => {});
    const decay = vi.fn();
    const createOscillator = vi.fn(() => ({
      frequency: { setValueAtTime() {} }, connect() {}, disconnect, start() {}, stop,
    })).mockImplementationOnce(() => { throw new Error("Device busy"); });
    const device = new class {
      onstatechange?: () => void;
      currentTime = 0;
      state = "running";
      resume = async () => {};
      close = close;
      createOscillator = createOscillator;
      createGain = () => ({
        gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime: decay },
        connect() {}, disconnect() {},
      });
    }();
    vi.stubGlobal("window", { AudioContext: vi.fn(function () { return device; }) });
    try {
      const audio = createFlashAudio();
      expect(await audio.activate()).toBe(true);
      const alert = () => audio.play(defaultSoundPolicy.events.ready, 100);
      expect(alert).not.toThrow();
      expect(audio.playing()).toBe(false);
      alert();
      alert();
      expect(disconnect).toHaveBeenCalledTimes(1);
      expect(stop).toHaveBeenCalledWith();
      audio.play({ ...defaultSoundPolicy.events.ready, volume: 1 }, 1);
      expect(decay.mock.lastCall?.[0]).toBeLessThan(0.225 / 10000);
      device.state = "suspended";
      device.onstatechange?.();
      expect(audio.playing()).toBe(false);
      expect(disconnect).toHaveBeenCalledTimes(3);
      device.state = "running";
      alert();
      audio.close();
      expect(disconnect).toHaveBeenCalledTimes(4);
      expect(close).toHaveBeenCalledOnce();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
