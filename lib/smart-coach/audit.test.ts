import { it, expect } from "vitest";
import { starter, validate, task, release } from "./lessons";
import { move, evaluate } from "./abacus";
import { policy, defaults, score, summarize, type Entry } from "./progress";

const p = { ...defaults, enabled: true };
const day = 86400000;
function record(at: number, variant = 0, index = 0): Entry {
  const l = starter[index];
  const checks = [0, 1, 2, 3].map((i) => [
    { path: task(l, variant, i).steps, hint: 0 },
  ]);
  return {
    at,
    lesson: l.id,
    version: l.version,
    result: score(l, variant, checks, 25),
  };
}
it("pins ordered prerequisites and rejects changed, contradictory or stale releases", () => {
  expect(() => validate([starter[1]])).toThrow();
  expect(() => validate([])).toThrow();
  const first = starter[0],
    q = first.tasks[0];
  expect(() =>
    validate([
      {
        ...first,
        tasks: [
          { ...q, steps: [1, 2, 1], method: true },
          ...first.tasks.slice(1),
        ],
      },
    ]),
  ).toThrow();
  expect(policy({ ...p, curriculum: release(7) }).enabled).toBe(true);
  expect(
    policy({ ...p, curriculum: release(7).replace("five@1", "five@2") })
      .enabled,
  ).toBe(false);
  expect(policy({ ...p, minutes: 8 }).enabled).toBe(false);
  expect(policy(p).enabled).toBe(true);
  expect(() => move(0, 0, 1, 2 as unknown as boolean)).toThrow();
});
it("checks alternative, required and mixed paths without registering unreviewed lessons", () => {
  const q = {
    start: 1,
    target: 3,
    steps: [4, 3],
    method: true,
    prompt: "1+3-1",
    rods: 1,
  };
  expect(evaluate(q, [4, 3]).ok).toBe(true);
  expect(evaluate(q, [3]).ok).toBe(false);
  expect(evaluate({ ...q, method: false }, [3]).ok).toBe(true);
  expect(starter.flatMap((l) => l.tasks).some((q) => q.method)).toBe(false);
});
it("preserves earned stars while recommending revision after a weak session", () => {
  const weak = record(day * 2);
  weak.result = { ...weak.result, independent: 0, examples: [], hints: 2 };
  const r = summarize(p, [record(0), record(day, 1), weak], [], day * 2);
  expect(r.skills[0]).toMatchObject({
    mastered: false,
    revision: true,
    stars: 3,
  });
  expect(r.next.id).toBe("first");
  expect(summarize({ ...p, rewards: false }, [record(0)], [], 1).stars).toBe(0);
});
it("balances an optional spaced review with the next lesson and respects local midnight", () => {
  const at = Date.parse("2026-12-31T17:59:59Z");
  const now = at + 1000;
  const r = summarize(
    { ...p, minutes: 10 },
    [record(at), record(at - 7 * day)],
    [],
    now,
  );
  expect(r.next.id).toBe("five");
  expect(r.review?.id).toBe("first");
  expect(r.months.map((m) => m.days)).toEqual([0, 0, 2, 0]);
  expect(r.week[5]).toMatchObject({
    count: 1,
    independent: 2,
    trials: 2,
    seconds: 25,
    assisted: 2,
  });
  expect(r.week.reduce((n, w) => n + w.count, 0)).toBe(1);
});
it("keeps old evidence readable without inventing support types or mixing versions", () => {
  const a = record(0);
  delete a.result.support;
  const r = summarize(p, [a, { ...record(0), version: 2 }], [], 0);
  expect(r.skills[0].support).toBeNull();
  expect(r.skills[0].runs).toBe(1);
  expect(r.archived).toEqual([{ label: "first · v2", count: 1 }]);
  expect(r.week.at(-1)?.count).toBe(2);
});
it("separates correction, hints, practice, demonstration and independent first tries", () => {
  const l = starter[0];
  const checks = [0, 1, 2, 3, 4].map((i) => [
    { path: task(l, 0, i).steps, hint: [0, 0, 2, 4, 0][i] },
  ]);
  checks[0].unshift({ path: [], hint: 0 });
  expect(score(l, 0, checks, 60)).toMatchObject({
    independent: 1,
    demo: 1,
    trials: 3,
    support: { guided: 0, corrected: 1, hinted: 1, practice: 1 },
  });
});
it("requires a full retained set before recommending a separate teacher review", () => {
  const entries = starter.flatMap((_, i) => [
    record(0, 0, i),
    record(day, 1, i),
  ]);
  expect(summarize(p, entries, [], day)).toMatchObject({
    readyForReview: true,
    physicalCount: 0,
  });
  expect(summarize({ ...p, count: 6 }, entries, [], day).readyForReview).toBe(
    false,
  );
});
