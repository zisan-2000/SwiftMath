import { evaluate } from "./abacus";
import { release, starter, task, type Lesson } from "./lessons";

export const defaults = {
  enabled: false,
  guardian: false,
  teacher: false,
  rewards: true,
  voice: true,
  count: 7,
  required: 1,
  days: 2,
  accuracy: 80,
};
export type Policy = typeof defaults & {
  curriculum?: string;
  minutes?: number;
};
// Policies issued before version pinning covered only this fixed starter sequence.
const legacy =
  "first@1,five@1,numbers@1,reading@1,plus@1,minus@1,places@1".split(",");
export function policy(value: unknown): Policy {
  const p = value as Policy;
  if (
    !p ||
    !["enabled", "guardian", "teacher", "rewards", "voice"].every(
      (k) => typeof p[k as keyof Policy] === "boolean",
    ) ||
    ![p.count, p.required, p.days, p.accuracy].every(Number.isInteger) ||
    p.count < 1 ||
    p.count > starter.length ||
    (p.minutes !== undefined && ![5, 10].includes(p.minutes)) ||
    (p.enabled &&
      (p.curriculum === undefined
        ? legacy.slice(0, p.count).join(",")
        : p.curriculum) !== release(p.count)) ||
    ![1, 2].includes(p.required) ||
    p.days < 2 ||
    p.days > 5 ||
    p.accuracy < 70 ||
    p.accuracy > 100
  )
    return defaults;
  return p;
}
export type Check = { path: number[]; hint: number };
export type Result = {
  independent: number;
  assisted: number;
  demo: number;
  misses: string[];
  examples: number[];
  seconds: number;
  hints: number;
  trials: number;
  // Older results did not distinguish these kinds of assistance.
  support?: {
    guided: number;
    hinted: number;
    corrected: number;
    practice: number;
  };
};
export function score(
  lesson: Lesson,
  variant: number,
  checks: Check[][],
  seconds: number,
): Result {
  if (
    !Array.isArray(checks) ||
    checks.length < 4 ||
    checks.length > 5 ||
    !Number.isInteger(seconds) ||
    seconds < 0
  )
    throw Error("Incomplete");
  const result: Result = {
    independent: 0,
    assisted: 0,
    demo: 0,
    misses: [],
    examples: [],
    seconds,
    hints: 0,
    trials: 0,
    support: { guided: 0, hinted: 0, corrected: 0, practice: 0 },
  };
  let retry = false;
  for (const [i, answers] of checks.entries()) {
    if (!Array.isArray(answers) || answers.length < 1 || answers.length > 40)
      throw Error("Missing answer");
    const q = task(lesson, variant, i);
    let help = 0;
    answers.forEach(({ path, hint }, j) => {
      if (!Number.isInteger(hint) || hint < help || hint > 4)
        throw Error("Invalid hint");
      help = hint;
      const verdict = evaluate(q, path);
      if (verdict.ok !== (j === answers.length - 1))
        throw Error("Invalid sequence");
      if (!verdict.ok) result.misses.push(verdict.kind);
    });
    if (help) result.hints++;
    if (i >= 2) result.trials++;
    if (i >= 2 && !help && answers.length === 1) {
      result.independent++;
      result.examples.push(lesson.tasks.indexOf(q));
    } else {
      if (help === 4) result.demo++;
      else {
        result.assisted++;
        const kind =
          answers.length > 1
            ? "corrected"
            : help
              ? "hinted"
              : i === 0
                ? "guided"
                : "practice";
        result.support![kind]++;
      }
      if (i >= 2) retry = true;
    }
  }
  if (retry !== (checks.length === 5)) throw Error("Retry required");
  return result;
}
export type Entry = {
  lesson: string;
  version: number;
  at: number;
  result: Result;
};
export type Guidance = {
  lesson: string;
  version: number;
  assigned: number;
  physical: number;
  note: string;
};
export const day = (at: number) => Math.floor((at + 21600000) / 86400000);

export function summarize(
  p: Policy,
  entries: Entry[],
  guidance: Guidance[],
  now: number,
  started: Pick<Entry, "lesson" | "version">[] = [],
) {
  const current = starter.slice(0, p.count);
  const archive = entries.filter(
    (e) => !current.some((l) => l.id === e.lesson && l.version === e.version),
  );
  const archived = Array.from(
    new Set(archive.map((e) => e.lesson + " · v" + e.version)),
  ).map((label) => ({
    label,
    count: archive.filter((e) => e.lesson + " · v" + e.version === label)
      .length,
  }));
  let open = true;
  const skills = starter.slice(0, p.count).map((lesson, index) => {
    const matches = (e: Pick<Entry, "lesson" | "version">) =>
      e.lesson === lesson.id && e.version === lesson.version;
    const rows = entries.filter(matches).sort((a, b) => b.at - a.at);
    const teacher = guidance.find(matches);
    const inProgress = started.some(matches);
    const recent = rows.slice(0, Math.max(5, p.days));
    const best = rows.reduce((v, e) => Math.max(v, e.result.independent), 0);
    const latest = rows[0];
    const passed = best >= p.required;
    const revision =
      !!latest &&
      (!passed ||
        latest.result.independent < p.required ||
        latest.result.hints >= 2 ||
        latest.result.misses.length >= 2);
    const sum = (
      key: "independent" | "trials" | "assisted" | "demo" | "hints",
    ) => recent.reduce((n, e) => n + e.result[key], 0);
    const independent = sum("independent"),
      trials = sum("trials");
    const hasMastery = (window: Entry[]) => {
      const last = window[0]?.result;
      if (
        !last ||
        last.independent < p.required ||
        last.hints >= 2 ||
        last.misses.length >= 2
      )
        return false;
      const retained = new Set(
        window
          .filter((e) => e.result.independent >= p.required)
          .map((e) => day(e.at)),
      ).size;
      return (
        retained >= p.days &&
        window.reduce(
          (n, e) =>
            n + e.result.independent * 100 - e.result.trials * p.accuracy,
          0,
        ) >= 0 &&
        new Set(window.flatMap((e) => e.result.examples)).size >= 3
      );
    };
    const mastered = !revision && hasMastery(recent);
    const earnedMastery =
      mastered ||
      rows.some((_, i) => i > 0 && hasMastery(rows.slice(i, i + 5)));
    const support = recent.every((e) => e.result.support)
      ? recent.reduce(
          (t, { result: { support: s } }) => ({
            guided: t.guided + s!.guided,
            hinted: t.hinted + s!.hinted,
            corrected: t.corrected + s!.corrected,
            practice: t.practice + s!.practice,
          }),
          { guided: 0, hinted: 0, corrected: 0, practice: 0 },
        )
      : null;
    const assigned = (teacher?.assigned ?? 0) > (latest?.at ?? 0);
    const unlocked = open;
    open = open && passed;
    const status = !unlocked
      ? "আগের ধাপ বাকি"
      : inProgress
        ? "চলছে"
        : revision
          ? "আবার দেখি"
          : mastered
            ? "আয়ত্তে"
            : passed
              ? "নিজে পেরেছ"
              : "শুরু করা যায়";
    const stars =
      p.rewards && latest ? 1 + Number(passed) + Number(earnedMastery) : 0;
    return {
      index,
      id: lesson.id,
      title: lesson.title,
      status,
      unlocked,
      assigned,
      support,
      inProgress,
      revision,
      passed,
      mastered,
      stars,
      teacher,
      independent,
      trials,
      assisted: sum("assisted"),
      demo: sum("demo"),
      hints: sum("hints"),
      history: recent.map((e) => ({
        at: e.at,
        correct: e.result.independent,
        total: e.result.trials,
        hints: e.result.hints,
      })),
      mistakes: recent.flatMap((e) => e.result.misses),
      runs: rows.length,
      at: latest?.at ?? 0,
    };
  });
  const available = skills.filter((s) => s.unlocked);
  const needsReview = available
    .filter((s) => s.revision)
    .sort(
      (a, b) =>
        a.independent / a.trials - b.independent / b.trials ||
        b.hints - a.hints ||
        a.at - b.at,
    );
  const spaced = available
    .filter((s) => s.passed && !s.mastered && day(s.at) < day(now))
    .sort((a, b) => a.at - b.at || b.hints - a.hints);
  const next =
    available.find((s) => s.assigned) ??
    available.find((s) => s.inProgress) ??
    needsReview[0] ??
    available.find((s) => !s.passed) ??
    available.find(
      (s) =>
        !s.mastered &&
        day(s.at) < day(now) &&
        (s.hints > 0 || s.mistakes.length > 0),
    ) ??
    [...available].sort(
      (a, b) => Number(a.mastered) - Number(b.mastered) || a.at - b.at,
    )[0];
  const review = [...needsReview, ...spaced].find(
    (a) => a.id !== next.id && day(a.at) < day(now),
  );
  const readyForReview =
    skills.length === starter.length && skills.every((s) => s.mastered);
  // Bangladesh dates. A rolling practice record, not four months of approved content.
  const today = new Date(day(now) * 86400000);
  const months = Array.from({ length: 4 }, (_, i) => {
    const first = Date.UTC(
      today.getUTCFullYear(),
      today.getUTCMonth() - 3 + i,
      1,
    );
    const after = Date.UTC(
      today.getUTCFullYear(),
      today.getUTCMonth() - 2 + i,
      1,
    );
    const log = entries.filter(
      (e) => day(e.at) * 86400000 >= first && day(e.at) * 86400000 < after,
    );
    return {
      first,
      days: new Set(log.map((e) => day(e.at))).size,
      lessons: log.length,
    };
  });
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = day(now) - 6 + i;
    const rows = entries.filter((e) => day(e.at) === date);
    return {
      date,
      independent: rows.reduce((n, e) => n + e.result.independent, 0),
      trials: rows.reduce((n, e) => n + e.result.trials, 0),
      assisted: rows.reduce((n, e) => n + e.result.assisted + e.result.demo, 0),
      count: rows.length,
      seconds: rows.reduce((n, e) => n + e.result.seconds, 0),
    };
  });
  return {
    skills,
    months,
    archived,
    review,
    readyForReview,
    physicalCount: skills.filter((s) => s.teacher?.physical).length,
    next,
    week,
    now,
    completed: skills.filter((s) => s.runs).length,
    stars: skills.reduce((n, s) => n + s.stars, 0),
  };
}
export type Report = ReturnType<typeof summarize>;
