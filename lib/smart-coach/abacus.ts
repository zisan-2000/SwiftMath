// Each decimal digit uniquely identifies a legal 1:4 rod. Place 0 is units.
export const places = ["একক", "দশক", "শতক"];
export const bn = (n: number) => n.toLocaleString("bn-BD");
export const valid = (n: number, rods: number) =>
  Number.isInteger(rods) &&
  rods >= 1 &&
  rods <= places.length &&
  Number.isInteger(n) &&
  n >= 0 &&
  n < 10 ** rods;

export function rod(n: number, p: number) {
  if (!valid(n, places.length) || !Number.isInteger(p) || !places[p])
    throw Error("Invalid rod");
  const digit = Math.floor(n / 10 ** p) % 10;
  return { upper: digit >= 5, lower: digit % 5 };
}

export function move(n: number, p: number, bead: number, engage: boolean) {
  const { upper, lower } = rod(n, p);
  if (
    typeof engage !== "boolean" ||
    !Number.isInteger(bead) ||
    bead < 0 ||
    bead > 4
  )
    throw Error("Invalid bead");
  const change =
    bead === 0
      ? 5 * (Number(engage) - Number(upper))
      : (engage ? Math.max(lower, bead) : Math.min(lower, bead - 1)) - lower;
  return n + change * 10 ** p;
}

export function correction(n: number, goal: number, rods: number) {
  if (!valid(n, rods) || !valid(goal, rods)) throw Error("Outside frame");
  for (let p = rods - 1; p >= 0; p--) {
    const a = rod(n, p),
      b = rod(goal, p);
    const top = a.upper !== b.upper;
    if (!top && a.lower === b.lower) continue;
    const engage = top ? b.upper : b.lower > a.lower;
    const bead = top ? 0 : engage ? b.lower : b.lower + 1;
    const up = top ? !engage : engage;
    const text =
      (rods > 1 ? places[p] + " ঘরে " : "") +
      (top
        ? "ওপরের গুটিটি"
        : "নিচের " + bn(Math.abs(b.lower - a.lower)) + "টি গুটি") +
      (up ? " ওপরে তোলো।" : " নিচে নামাও।");
    return {
      p,
      bead,
      up,
      text,
      next: move(n, p, bead, engage),
      kind:
        rods > 1 && p > 0 ? "স্থানীয় মান" : top ? "পাঁচের গুটি" : "এককের গুটি",
    };
  }
}

export type Exercise = {
  start: number;
  target: number;
  rods: number;
  steps: number[];
  prompt: string;
  method?: boolean;
  read?: boolean;
};
export function evaluate(q: Exercise, path: number[]) {
  let n = q.start;
  if (!Array.isArray(path) || path.length > 256) throw Error("Invalid attempt");
  for (const step of path) {
    if (
      !valid(step, q.rods) ||
      (!q.read && correction(n, step, q.rods)?.next !== step)
    )
      throw Error("Impossible movement");
    n = step;
  }
  if (q.read && path.length !== 1) throw Error("Choose a value");
  const correct = n === q.target;
  const onPath = path.every((v, i) => v === q.steps[i]);
  if (q.method && !onPath)
    return {
      ok: false,
      kind: "সূত্র",
      text: correct
        ? "ফল ঠিক! আবার শুরু করে সূত্রের ধাপগুলো দেখাও।"
        : "আবার শুরু করে সূত্রের ধাপগুলো দেখো।",
    };
  if (correct && (!q.method || path.length === q.steps.length))
    return { ok: true, kind: "", text: "দারুণ! একদম ঠিক হয়েছে।" };
  if (q.read)
    return {
      ok: false,
      kind: "গুটি পড়া",
      text: "মাঝের দাগ ছুঁয়ে থাকা গুটিগুলো আবার গুনে দেখো।",
    };
  const hint = correction(
    n,
    q.method ? q.steps[path.length] : q.target,
    q.rods,
  )!;
  return { ok: false, kind: hint.kind, text: hint.text };
}
