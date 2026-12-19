import { bn, correction, evaluate, valid, type Exercise } from "./abacus";

export type Lesson = {
  id: string;
  version: number;
  requires: string | null;
  title: string;
  objective: string;
  rule: string;
  home: string;
  tasks: Exercise[];
};
function form(target: number, rods = 1): Exercise {
  const steps: number[] = [];
  for (let n = 0; n !== target;) {
    n = correction(n, target, rods)!.next;
    steps.push(n);
  }
  return { start: 0, target, rods, steps, prompt: bn(target) + " তৈরি করো" };
}
function calculate(start: number, delta: number, steps?: number[]): Exercise {
  const target = start + delta;
  return {
    start,
    target,
    rods: Math.max(start, target) >= 10 ? 2 : 1,
    steps: steps ?? [target],
    method: !!steps,
    prompt:
      bn(start) + (delta < 0 ? " − " : " + ") + bn(Math.abs(delta)) + " = ?",
  };
}
export const starter: Lesson[] = [
  {
    id: "first",
    requires: null,
    version: 1,
    title: "আমার প্রথম গুটি",
    objective: "১ থেকে ৪ তৈরি করা",
    rule: "মাঝের দাগের দিকে গুটি তোলো। নিচের প্রতিটি গুটির মান এক।",
    home: "বাসার অ্যাবাকাসে প্রথমে ১, তারপর ২ থেকে ৪টি গুটি দাগের কাছে আনতে বলুন।",
    tasks: [1, 2, 3, 4].map((n) => form(n)),
  },
  {
    id: "five",
    requires: "first",
    version: 1,
    title: "পাঁচের গুটি",
    objective: "ওপরের গুটি দিয়ে পাঁচ যোগ করা",
    rule: "ওপরের গুটি দাগের কাছে এলে পাঁচ যোগ হয়।",
    home: "১টি নিচের গুটি দিয়ে শুরু করুন। ওপরের গুটি নামালে কত হয় জিজ্ঞেস করুন।",
    tasks: [0, 1, 2, 3, 4].map((n) => calculate(n, 5)),
  },
  {
    id: "numbers",
    requires: "five",
    version: 1,
    title: "সংখ্যার খেলা",
    objective: "৫ থেকে ৯ তৈরি করা",
    rule: "পাঁচের সঙ্গে নিচের গুটির মান যোগ করো।",
    home: "বাসার অ্যাবাকাসে ৭ বানাতে বলুন। পাঁচ আর কত লাগে জিজ্ঞেস করুন।",
    tasks: [7, 6, 8, 9, 5].map((n) => form(n)),
  },
  {
    id: "reading",
    requires: "numbers",
    version: 1,
    title: "গুটি পড়ি",
    objective: "দাগের কাছে থাকা গুটি দেখে সংখ্যা বলা",
    rule: "ওপরে পাঁচ, নিচে এক করে গোনো। দাগ থেকে দূরের গুটি গুনবে না।",
    home: "০, ৩, ৫ ও ৮ সাজিয়ে একে একে পড়তে বলুন।",
    tasks: [6, 3, 0, 8, 5, 9, 1, 7, 4, 2].map((n) => ({
      start: n,
      rods: 1,
      target: n,
      steps: [n],
      prompt: "কত দেখছ?",
      read: true,
    })),
  },
  {
    id: "plus",
    requires: "reading",
    version: 1,
    title: "প্রথম যোগ",
    objective: "সরাসরি যোগ করা",
    rule: "যত যোগ করবে তত মানের গুটি দাগের কাছে আনো।",
    home: "২ দিয়ে শুরু করে আরও ১ যোগ করতে বলুন। এরপর ৫ এর সঙ্গে ২ যোগ করতে দিন।",
    tasks: [
      calculate(2, 1),
      calculate(1, 3),
      calculate(5, 2),
      calculate(6, 2),
      calculate(7, 1),
    ],
  },
  {
    id: "minus",
    requires: "plus",
    version: 1,
    title: "প্রথম বিয়োগ",
    objective: "সরাসরি বিয়োগ করা",
    rule: "যত বিয়োগ করবে তত মানের গুটি দাগ থেকে সরাও।",
    home: "৭ সাজিয়ে ২ সরাতে বলুন। এবার ৪ থেকে ১ কমাতে বলুন।",
    tasks: [
      calculate(7, -2),
      calculate(4, -1),
      calculate(9, -3),
      calculate(3, -2),
      calculate(8, -5),
    ],
  },
  {
    id: "places",
    requires: "minus",
    version: 1,
    title: "বাসায় দেখাই",
    objective: "দশক ও এককের ঘরে সংখ্যা সাজানো",
    rule: "বাঁয়ে দশক, ডানে একক। দশকের ঘরে একটি নিচের গুটির মান দশ।",
    home: "দুই ঘরে ১২ আর ২৩ বানিয়ে দেখাতে বলুন। দশক কোনটি জিজ্ঞেস করুন।",
    tasks: [12, 21, 23, 14, 32, 40].map((n) => form(n, 2)),
  },
];
export function validate(content: Lesson[]) {
  if (!content.length) throw Error("Empty course");
  let previous: string | null = null;
  const ids = new Set<string>();
  for (const l of content) {
    if (
      l.requires !== previous ||
      ![l.id, l.title, l.rule, l.home, l.objective].every((t) => t.trim()) ||
      ids.has(l.id) ||
      !Number.isInteger(l.version) ||
      l.version < 1 ||
      l.tasks.length < 4 ||
      new Set(l.tasks.map((q) => q.prompt + q.start)).size < 4
    )
      throw Error("Invalid lesson");
    previous = l.id;
    ids.add(l.id);
    for (const q of l.tasks) {
      if (
        !q.prompt.trim() ||
        !q.steps.length ||
        q.steps.at(-1) !== q.target ||
        (q.method && q.steps.slice(0, -1).includes(q.target)) ||
        !valid(q.start, q.rods) ||
        !valid(q.target, q.rods) ||
        (q.read ? q.start !== q.target : q.start === q.target) ||
        !evaluate(q, q.steps).ok
      )
        throw Error("Invalid demonstration");
    }
  }
}
validate(starter);
export const release = (count: number) =>
  starter
    .slice(0, count)
    .map((l) => l.id + "@" + l.version)
    .join(",");

export function task(lesson: Lesson, variant: number, index: number) {
  // Always demonstrate the introductory example. Rotate the other examples on revision.
  const size = lesson.tasks.length - 1;
  return lesson.tasks[index === 0 ? 0 : 1 + ((variant + index - 1) % size)];
}
