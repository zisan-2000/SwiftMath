import { describe, it, expect } from "vitest";
import { rod, move, evaluate, valid, correction } from "./abacus";
import { starter, task, validate } from "./lessons";
import { defaults, policy, score, summarize } from "./progress";

describe("Soroban", () => {
  it("represents every state, groups lower beads and clears", () => {
    for (let n = 0; n < 1000; n++) {
      const value = [0, 1, 2].reduce((sum, p) => {
        const r = rod(n, p);
        return sum + 10 ** p * (5 * Number(r.upper) + r.lower);
      }, 0);
      expect(value).toBe(n);
    }
    for (let n = 0; n < 10; n++) {
      expect(move(move(n, 0, 0, false), 0, 1, false)).toBe(0);
      for (let i = 0; i < 5; i++) {
        const next = move(n, 0, i, true);
        expect(move(next, 0, i, true)).toBe(next);
        expect(valid(next, 1)).toBe(true);
      }
    }
    expect(move(7, 0, 1, false)).toBe(5);
    expect(move(5, 0, 4, true)).toBe(9);
    expect(move(20, 1, 4, true)).toBe(40);
    expect(() => move(9, 0, 5, true)).toThrow();
    expect(() => rod(-1, 0)).toThrow();
    expect(valid(1000, 3)).toBe(false);
    expect(valid(0, 1)).toBe(true);
    let n = 0;
    for (let i = 0; i < 10000; i++) n = move(n, 0, 0, i % 2 === 0);
    expect(n).toBe(0);
  });
  it("checks steps, allows alternative paths, identifies exact corrections", () => {
    const q = { prompt: "7", start: 0, target: 7, rods: 1, steps: [5, 7] };
    expect(evaluate(q, [2, 7]).ok).toBe(true);
    expect(evaluate({ ...q, method: true }, [2, 7]).kind).toBe("সূত্র");
    expect(() => evaluate(q, [7])).toThrow();
    expect(correction(7, 8, 1)?.next).toBe(8);
    for (const [start, ...steps] of [
      [4, 9, 7],
      [8, 18, 15],
      [15, 5, 8],
      [7, 5],
      [1, 3],
    ]) {
      const item = {
        ...q,
        rods: 2,
        start,
        steps,
        target: steps.at(-1)!,
        method: true,
      };
      expect(evaluate(item, steps).ok).toBe(true);
      expect(evaluate(item, []).ok).toBe(false);
    }
  });
  it("rejects impossible or ambiguous content", () => {
    validate(starter);

    for (const l of starter)
      for (let variant = 0; variant < l.tasks.length; variant++) {
        const checks = [0, 1, 2, 3].map((i) => [
          { path: task(l, variant, i).steps, hint: 0 },
        ]);
        expect(score(l, variant, checks, 20).independent).toBe(2);
      }
    expect(() => validate([...starter, ...starter])).toThrow();
    expect(() => validate([{ ...starter[0], tasks: [] }])).toThrow();
  });
});
describe("evidence", () => {
  const p = { ...defaults, enabled: true };
  const l = starter[0];
  const answers = (variant: number) =>
    [0, 1, 2, 3].map((i) => [{ path: task(l, variant, i).steps, hint: 0 }]);
  const entry = (at: number, variant = 0) => ({
    lesson: l.id,
    version: l.version,
    at,
    result: score(l, variant, answers(variant), 30),
  });
  it("requires independent attempts, penalizes no exploratory movements", () => {
    expect(() => score(l, 0, [], 0)).toThrow();
    const a = answers(0);
    a[2][0].hint = 4;
    expect(() => score(l, 0, a, 0)).toThrow();
    a.push([{ path: task(l, 0, 4).steps, hint: 0 }]);
    expect(score(l, 0, a, 0)).toMatchObject({
      independent: 2,
      assisted: 2,
      demo: 1,
      hints: 1,
    });
    a[2].push(a[2][0]);
    expect(() => score(l, 0, a, 0)).toThrow();
  });
  it("prioritizes a teacher revision only when unlocked and keeps observation separate", () => {
    const teacher = {
      lesson: "first",
      version: 1,
      assigned: 300,
      physical: 150,
      note: "Observed",
    };
    const r = summarize(p, [entry(200)], [teacher], 400);
    expect(r.next.id).toBe("first");
    expect(r.next.mastered).toBe(false);
    expect(summarize(p, [entry(350)], [teacher], 400).next.id).toBe("five");
    expect(
      summarize(p, [], [{ ...teacher, lesson: "five" }], 400).next.id,
    ).toBe("first");
    expect(summarize(p, [], [], 400, [teacher]).next.inProgress).toBe(true);
  });
  it("keeps failed checks, hints and demonstrations separate from independent results", () => {
    const a = answers(0);
    a[2].unshift({ path: [1], hint: 0 });
    a[3][0].hint = 3;
    a.push([{ path: task(l, 0, 4).steps, hint: 4 }]);
    const result = score(l, 0, a, 20);
    expect(result).toMatchObject({
      independent: 0,
      trials: 3,
      assisted: 4,
      hints: 2,
      demo: 1,
    });
    expect(result.misses).toHaveLength(1);
    const r = summarize(p, [{ ...entry(0), result }], [], 100);
    expect(r.next.revision).toBe(true);
    expect(r.skills[1].unlocked).toBe(false);
  });
  it("gates mastery by retention, lesson version and variations, caps rewards", () => {
    const day = 86400000;
    const report = (rows: ReturnType<typeof entry>[]) =>
      summarize(p, rows, [], day);
    expect(report([]).next.trials).toBe(0);
    expect(report([{ ...entry(0), version: 2 }]).stars).toBe(0);
    expect(report([entry(0), entry(0, 1)]).skills[0].mastered).toBe(false);
    expect(report([entry(0), entry(day)]).skills[0].mastered).toBe(false);
    expect(report([entry(0), entry(day, 1)]).skills[0].mastered).toBe(true);
    expect(report([entry(0), entry(day, 1), entry(day, 1)]).stars).toBe(3);
    expect(policy({ ...p, days: 1 }).enabled).toBe(false);
  });
});
