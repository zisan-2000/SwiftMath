import { useState, useEffect, useRef } from "react";
import {
  ArrowLeft,
  Lightbulb,
  RotateCcw,
  Volume2,
  VolumeX,
  Speech,
  Undo2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { BeadMascot } from "@/components/student/v6/bead-mascot";
import { bn, move, rod, correction, evaluate } from "@/lib/smart-coach/abacus";
import { task, type Lesson } from "@/lib/smart-coach/lessons";
import type { Check } from "@/lib/smart-coach/progress";
import { Abacus } from "./abacus";
import type { useCoachAudio } from "./audio";
import s from "./coach.module.css";

export type Draft = {
  lesson: string;
  id: string;
  variant: number;
  version: number;
  checks: Check[][];
  path: number[];
  errors: Check[];
  hint: number;
  watch: boolean;
  done: boolean;
  seconds: number;
};
export const blank = {
  checks: [],
  path: [],
  errors: [],
  hint: 0,
  watch: true,
  done: false,
  seconds: 0,
};
type Props = {
  lesson: Lesson;
  draft: Draft;
  update: (d: Draft) => void;
  exit: () => void;
  audio: ReturnType<typeof useCoachAudio>;
  voice: boolean;
  storageWarning: boolean;
};
export function Player({
  lesson,
  draft: d,
  update,
  exit,
  audio,
  voice,
  storageWarning,
}: Props) {
  const stage = d.checks.length;
  const q = task(lesson, d.variant, stage);
  const [frame, setFrame] = useState(0);
  const [replay, setReplay] = useState(0);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [showDemo, setDemo] = useState(false);
  const watching = d.watch || showDemo;
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const current = d.path.at(-1) ?? q.start;
  const value = watching && !q.read ? (q.steps[frame - 1] ?? q.start) : current;
  const end = frame >= q.steps.length;
  const target = watching
    ? q.steps[frame]
    : q.method
      ? q.steps[d.path.length]
      : q.target;
  const guide =
    !q.read && (watching || stage === 0 || d.hint >= 3) && target !== undefined
      ? correction(value, target, q.rods)
      : undefined;
  const stageName = watching
    ? "দেখে শেখো"
    : stage === 0
      ? "সঙ্গে করো"
      : stage === 1
        ? "অনুশীলন"
        : stage === 4
          ? "আরেকটি চেষ্টা"
          : "নিজে করো";
  const detail =
    watching && end
      ? q.read
        ? "সংখ্যাটি " + bn(q.target)
        : "হলো " + bn(q.target) + "। এবার তুমি করো।"
      : (guide?.text ??
        (watching || stage === 0 || d.hint >= 2
          ? lesson.rule
          : d.hint === 1
            ? "মাঝের দাগের কাছে কোন গুটিগুলো আছে দেখো।"
            : q.read
              ? "সংখ্যাটি বেছে নাও।"
              : "গুটি চাপো বা টেনে সরাও।"));
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    dialog.current?.scrollTo(0, 0);
    title.current?.focus({ preventScroll: true });
  }, [stage, watching]);
  useEffect(() => {
    if (!watching || end) return;
    const id = setTimeout(() => setFrame((f) => f + 1), 1450);
    return () => clearTimeout(id);
  }, [watching, frame, end, replay]);
  useEffect(() => {
    if (success)
      dialog.current
        ?.querySelector<HTMLButtonElement>("[data-next]")
        ?.focus({ preventScroll: true });
  }, [success]);
  function again() {
    audio.stop();
    setFrame(0);
    setReplay((r) => r + 1);
  }
  function change(path: number[]) {
    audio.stop();
    setMessage("");
    update({ ...d, path });
  }
  function check() {
    if (q.read && !d.path.length) {
      setMessage("একটি সংখ্যা বেছে নাও।");
      return;
    }
    const verdict = evaluate(q, d.path);
    const answer = { path: d.path, hint: d.hint };
    audio.stop();
    setMessage(
      verdict.ok && d.errors.length
        ? "দারুণ! এবার ঠিক করে ফেলেছ।"
        : verdict.text,
    );
    if (!verdict.ok) {
      if (d.errors.length >= 39) {
        setMessage("একটু বিরতি নিয়ে ধাপটি আবার শুরু করো।");
        update({ ...d, path: [], errors: [d.errors[0]], hint: 4 });
        return;
      }
      update({
        ...d,
        errors: [...d.errors, answer],
        hint: Math.max(1, d.hint),
      });
      return;
    }
    audio.cue("correct");
    setSuccess(true);
    dialog.current?.scrollTo(0, 0);
  }
  function next() {
    const checks = [...d.checks, [...d.errors, { path: d.path, hint: d.hint }]];
    const retry = checks.slice(2).some((a) => a.length > 1 || a[0].hint > 0);
    const done = checks.length >= 4 && (!retry || checks.length === 5);
    setMessage("");
    setSuccess(false);
    setFrame(0);
    audio.stop();
    if (!done) audio.cue("next");
    update({ ...d, checks, errors: [], path: [], hint: 0, done });
  }
  const instruction =
    message ||
    (q.read && !watching && d.hint >= 3
      ? "দাগের কাছে উপরে " +
        bn(q.start >= 5 ? 1 : 0) +
        "টি আর নিচে " +
        bn(q.start % 5) +
        "টি গুটি আছে।"
      : detail);
  return (
    <dialog
      className={s.focus}
      ref={dialog}
      aria-label={lesson.title}
      onCancel={(e) => {
        e.preventDefault();
        exit();
      }}
    >
      <section className={s.player} data-independent={!watching && stage >= 2}>
        <div className={s.bar}>
          <Button
            variant="ghost"
            size="icon"
            aria-label="ফিরে যাও"
            onClick={exit}
          >
            <ArrowLeft />
          </Button>
          <div className={s.stage}>
            {stageName}
            <progress
              aria-label="পাঠের অগ্রগতি"
              value={watching ? 0 : stage + 1}
              max={stage === 4 ? 5 : 4}
            />
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label={audio.level ? "শব্দ বন্ধ" : "শব্দ চালু"}
            onClick={audio.toggle}
          >
            {audio.level ? <Volume2 /> : <VolumeX />}
          </Button>
          <input
            aria-label="শব্দের মাত্রা"
            type="range"
            min={0}
            max={100}
            value={audio.level}
            onChange={(e) => audio.volume(+e.target.value)}
          />
        </div>
        <div key={stage} className={s.lesson}>
          <div className={s.guide}>
            {storageWarning && (
              <small role="alert">এই ট্যাব বন্ধ করলে অসমাপ্ত কাজ হারাবে।</small>
            )}
            <h1 tabIndex={-1} ref={title}>
              {q.prompt}
            </h1>
            <div
              className={s.row}
              data-tone={
                success ? "ok" : message || (!watching && d.hint) ? "hint" : ""
              }
            >
              <span className={s.buddy}>
                <BeadMascot
                  illustration
                  mood={
                    success
                      ? "complete"
                      : message
                        ? "thinking"
                        : watching
                          ? "teaching"
                          : "encouraging"
                  }
                />
              </span>
              <p key={d.hint} role="status" className={s.instruction}>
                {instruction}
              </p>
              {voice && (
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={!audio.level}
                  aria-label="বাংলায় শুনি"
                  onClick={() => audio.speak(q.prompt + "। " + instruction)}
                >
                  <Speech />
                </Button>
              )}
            </div>
            {audio.missing && (
              <small role="status">
                বাংলা কণ্ঠ পাওয়া যায়নি। লেখাটি দেখে করো।
              </small>
            )}
            {watching && <p>{lesson.rule}</p>}
          </div>
          <div className={s.board}>
            <Abacus
              rods={q.rods}
              value={q.read ? q.start : value}
              guide={guide}
              reading={q.read && (d.hint >= 3 || watching)}
              onMove={
                watching || success || q.read
                  ? undefined
                  : (p, bead, engage) => {
                      const r = rod(current, p);
                      const n = move(
                        current,
                        p,
                        bead,
                        engage ?? (bead === 0 ? !r.upper : bead > r.lower),
                      );
                      if (n !== current && d.path.length < 256) {
                        change([...d.path, n]);
                        audio.cue("move");
                      } else if (d.path.length >= 256)
                        setMessage("আবার সাজাতে শুরুতে ফিরো।");
                    }
              }
            />
            {!q.read && (
              <div role="status" className={s.value}>
                এখন <strong>{bn(value)}</strong>
              </div>
            )}
          </div>
          <div className={s.controls}>
            {watching ? (
              <>
                <Button variant="outline" onClick={again}>
                  <RotateCcw />
                  আবার দেখি
                </Button>
                <Button
                  disabled={!end}
                  onClick={() => {
                    audio.stop();
                    setDemo(false);
                    setMessage("");
                    setFrame(0);
                    update({ ...d, watch: false, path: [] });
                  }}
                >
                  এবার আমি
                </Button>
              </>
            ) : success ? (
              <Button data-next className={s.fill} onClick={next}>
                {stage >= 3 ? "এগিয়ে চলো" : "পরের ধাপ"}
              </Button>
            ) : (
              <>
                {q.read ? (
                  <div className={s.numbers}>
                    {Array.from({ length: 10 }, (_, n) => (
                      <Button
                        variant={d.path[0] === n ? "default" : "outline"}
                        key={n}
                        aria-pressed={d.path[0] === n}
                        onClick={() => change([n])}
                      >
                        {bn(n)}
                      </Button>
                    ))}
                  </div>
                ) : (
                  <>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="শুরুতে ফিরি"
                      onClick={() => change([])}
                    >
                      <RotateCcw />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      disabled={!d.path.length}
                      aria-label="শেষ চাল ফেরাও"
                      onClick={() => change(d.path.slice(0, -1))}
                    >
                      <Undo2 />
                    </Button>
                  </>
                )}
                <Button
                  variant="outline"
                  onClick={() => {
                    audio.stop();
                    const hint = Math.min(4, d.hint + 1);
                    setMessage("");
                    update({ ...d, hint });
                    if (hint === 4) {
                      again();
                      setDemo(true);
                    }
                  }}
                >
                  <Lightbulb />
                  {d.hint >= 3 ? "দেখাও" : "ইশারা"}
                </Button>
                <Button className={s.fill} onClick={check}>
                  মিলিয়ে দেখি
                </Button>
              </>
            )}
          </div>
        </div>
      </section>
    </dialog>
  );
}
