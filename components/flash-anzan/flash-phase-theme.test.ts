import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("./flash.css", import.meta.url), "utf8");
const phases = [
  "ready",
  "numbers",
  "writing",
  "gap",
  "next",
  "reveal",
  "complete",
] as const;
function palette(phase: string, dark: boolean) {
  const selector = `${dark ? ".dark " : ""}.flash-phase-surface[data-flash-phase="${phase}"]`;
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const block = css.match(new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]+)\\}`));
  if (!block) throw Error(`Missing palette: ${selector}`);
  return Object.fromEntries(
    [...block[1].matchAll(/--flash-([a-z-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [
      m[1],
      m[2],
    ]),
  );
}
function rgb(hex: string) {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
}
function luminance(channels: number[]) {
  return channels
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
}
function contrast(a: number[], b: number[]) {
  const x = luminance(a),
    y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
function mix(a: string, b: string, t: number) {
  return rgb(a).map((v, i) => v * (1 - t) + rgb(b)[i] * t);
}

describe("Flash phase accessibility — actual stylesheet tokens", () => {
  for (const dark of [false, true]) {
    for (const phase of phases)
      it(`${dark ? "dark" : "light"} ${phase} has readable value, helper and badge text`, () => {
        const p = palette(phase, dark);
        if (phase === "numbers")
          expect(
            contrast(rgb(p["number-ink"]), rgb(p["number-bg"])),
          ).toBeGreaterThanOrEqual(7);
        for (const [ink, bg] of [
          [p.ink, p.bg],
          [p.muted, p.bg],
          [p.ink, p.badge],
        ])
          expect(contrast(rgb(ink), rgb(bg))).toBeGreaterThanOrEqual(4.5);
      });
    it(`${dark ? "dark" : "light"} phase transitions keep foregrounds readable between palette endpoints`, () => {
      for (const from of phases)
        for (const to of phases)
          for (const t of [0.25, 0.5, 0.75]) {
            const a = palette(from, dark),
              b = palette(to, dark);
            expect(
              contrast(mix(a.ink, b.ink, t), mix(a.bg, b.bg, t)),
            ).toBeGreaterThanOrEqual(4.5);
            expect(
              contrast(mix(a.muted, b.muted, t), mix(a.bg, b.bg, t)),
            ).toBeGreaterThanOrEqual(4.5);
          }
      expect(new Set(phases.map((p) => palette(p, dark).bg)).size).toBe(7);
    });
  }
  it("supports reduced motion and system forced colors without per-number opacity flashes", () => {
    expect(css).toContain("prefers-reduced-motion: reduce");
    expect(css).toContain("animation: none !important");
    expect(css).toContain("transition: none !important");
    expect(css).toContain("forced-colors: active");
    expect(css).toContain("CanvasText");
    expect(css).not.toContain("flash-number-reveal");
    expect(css).not.toMatch(/opacity:\s*0\.25/);
  });
});
