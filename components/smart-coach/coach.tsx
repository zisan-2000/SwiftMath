"use client";
import { useEffect, useState, useRef } from "react";
import { Play, Star, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BeadMascot } from "@/components/student/v6/bead-mascot";
import { startLesson, saveLesson } from "@/app/student/smart-coach/actions";
import { starter, task } from "@/lib/smart-coach/lessons";
import {
  score,
  summarize,
  type Policy,
  type Report,
  type Result,
} from "@/lib/smart-coach/progress";
import { bn, valid } from "@/lib/smart-coach/abacus";
import { useCoachAudio } from "./audio";
import { Journey } from "./journey";
import { Player, blank, type Draft } from "./player";
import s from "./coach.module.css";

type Data = { policy: Policy; report: Report };
export function Coach({
  name,
  scope,
  initial,
  audioScope,
  demo = false,
}: {
  name: string;
  scope: string;
  audioScope?: string;
  initial: Data;
  demo?: boolean;
}) {
  const [{ policy, report }, setData] = useState(initial);
  const [draft, setDraft] = useState<Draft>();
  const [active, setActive] = useState(false);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState("");
  const [local, setLocal] = useState(true);
  const [result, setResult] = useState<Result>();
  const title = useRef<HTMLHeadingElement>(null);
  const last = useRef(0);
  const remainder = useRef(0);
  const audio = useCoachAudio(audioScope ?? scope, policy.voice);
  const key = "coach-v1-" + scope;
  const skill =
    report.skills.find((a) => a.id === draft?.lesson) ?? report.next;
  const lesson = starter[skill.index];
  useEffect(() => {
    if (demo) return;
    try {
      const json = sessionStorage.getItem(key);
      if (!json) return;
      const item = JSON.parse(json);
      const content = starter.find(
        (l) => l.id === item.lesson && l.version === item.version,
      );
      if (
        content &&
        Number.isSafeInteger(item.variant) &&
        item.variant >= 0 &&
        typeof item.id === "string" &&
        item.id.length === 36 &&
        Array.isArray(item.errors) &&
        item.errors.length <= 39 &&
        Number.isInteger(item.hint) &&
        item.hint >= 0 &&
        item.hint <= 4 &&
        Number.isSafeInteger(item.seconds) &&
        item.seconds >= 0 &&
        typeof item.watch === "boolean" &&
        typeof item.done === "boolean" &&
        initial.report.skills.some((a) => a.id === item.lesson && a.unlocked) &&
        Array.isArray(item.checks) &&
        item.checks.length <= (item.done ? 5 : 4) &&
        Array.isArray(item.path) &&
        item.path.length <= 256 &&
        item.path.every((n: number) =>
          valid(n, task(content, item.variant, item.checks.length).rods),
        ) &&
        item.expires > Date.now()
      )
        queueMicrotask(() => {
          setDraft(item);
          if (item.done) {
            setActive(true);
            setFailure("শেষ পাঠের ফল জমা দেওয়া বাকি।");
          }
        });
    } catch {
      queueMicrotask(() => setLocal(false));
    }
  }, [key, demo, initial]);
  useEffect(() => {
    if (!active) title.current?.focus({ preventScroll: true });
    function pause() {
      last.current = document.hidden ? 0 : Date.now();
    }
    document.addEventListener("visibilitychange", pause);
    return () => document.removeEventListener("visibilitychange", pause);
  }, [active, result]);
  function remember(d?: Draft) {
    setDraft(d);
    if (demo) return;
    try {
      if (d)
        sessionStorage.setItem(
          key,
          JSON.stringify({ ...d, expires: Date.now() + 86400000 }),
        );
      else sessionStorage.removeItem(key);
    } catch {
      setLocal(false);
    }
  }
  function back() {
    if (
      active &&
      draft &&
      !local &&
      !confirm("এখন বের হলে কাজ হারাবে। বের হবে?")
    )
      return;
    audio.stop();
    setActive(false);
    setResult(undefined);
    setFailure("");
    window.scrollTo(0, 0);
  }
  async function start(id: string) {
    if (pending) return;
    if (!demo && !navigator.onLine && draft?.lesson !== id) {
      setFailure("ইন্টারনেট নেই। সংযোগ ফিরলে আবার পাঠটি খোলো।");
      return;
    }
    if (
      draft &&
      draft.lesson !== id &&
      !confirm(
        "অন্য পাঠ শুরু করলে এই ট্যাবের অসমাপ্ত অংশ চলে যাবে। এগিয়ে যাবে?",
      )
    )
      return;
    void audio.start();
    setFailure("");
    setPending(true);
    try {
      const l = starter.find((item) => item.id === id)!;
      const run =
        draft?.lesson === id
          ? draft
          : demo
            ? {
                ...blank,
                id: "demo",
                lesson: id,
                version: l.version,
                variant: 0,
              }
            : await startLesson(id);
      if (!run || run.version !== l.version) {
        setFailure("পাঠটি বদলেছে। পাতা আবার খোলো।");
        return;
      }
      remember({ ...blank, ...run });
      setActive(true);
      remainder.current = 0;
      last.current = Date.now();
      window.scrollTo(0, 0);
    } catch {
      setFailure("সংযোগ দেখে আবার চেষ্টা করো। প্রয়োজনে আবার লগইন করো।");
    } finally {
      setPending(false);
    }
  }
  async function submit(d: Draft) {
    if (!demo && !navigator.onLine) {
      setFailure("ফল জমা হয়নি। সংযোগ ফিরলে আবার জমা দাও।");
      return;
    }
    setPending(true);
    setFailure("");
    try {
      const saved = demo
        ? demoSave(d)
        : await saveLesson(d.id, d.checks, d.seconds);
      if (!saved) {
        setFailure("পাঠ বা অনুমতি বদলেছে। ফল জমা হয়নি। শিক্ষককে জানাও।");
        return;
      }
      const earned = saved.report.skills.find((s) => s.id === d.lesson);
      audio.cue(
        earned && earned.stars > skill.stars && earned.passed
          ? "milestone"
          : "complete",
      );
      setActive(false);
      setData({ policy: saved.policy, report: saved.report });
      setResult(saved.result);
      remember();
      window.scrollTo(0, 0);
    } catch {
      setFailure(
        "ফল জমা হয়নি। ইন্টারনেট দেখে আবার চেষ্টা করো। প্রয়োজনে লগইন করো।",
      );
    } finally {
      setPending(false);
    }
  }
  function demoSave(d: Draft) {
    const result = score(lesson, d.variant, d.checks, d.seconds);
    const at = Date.now();
    return {
      result,
      policy,
      report: summarize(
        policy,
        [{ lesson: lesson.id, version: lesson.version, result, at }],
        [],
        at,
      ),
    };
  }
  const [finished, setFinished] = useState("");
  function update(d: Draft) {
    const now = Date.now();
    if (last.current)
      remainder.current += Math.max(0, Math.min(30000, now - last.current));
    d = { ...d, seconds: d.seconds + Math.floor(remainder.current / 1000) };
    remainder.current %= 1000;
    last.current = now;
    remember(d);
    if (d.done) {
      setFinished(d.lesson);
      void submit(d);
    }
  }
  const done = report.skills.find((a) => a.id === finished);
  return (
    <div className={s.coach} data-smart-coach lang="bn">
      {demo && (
        <p className={s.tag}>ভর্তি ডেমো · নমুনা তথ্য · ফল সংরক্ষণ করা হবে না</p>
      )}
      {failure && (
        <p role="alert" className={s.warning}>
          {failure}
        </p>
      )}
      {failure && !demo && (
        <a href="/login?redirect=/student/smart-coach" className="underline">
          লগইন করে ফিরি
        </a>
      )}
      {active && draft && !draft.done ? (
        <>
          <Player
            draft={draft}
            update={update}
            lesson={lesson}
            audio={audio}
            voice={policy.voice}
            storageWarning={!demo && !local}
            exit={back}
          />
        </>
      ) : active && draft?.done ? (
        <section className={s.panel} aria-live="polite">
          {pending ? (
            "ফল জমা হচ্ছে…"
          ) : (
            <>
              <Button
                onClick={() => {
                  setFinished(draft.lesson);
                  void submit(draft);
                }}
              >
                আবার জমা দাও
              </Button>
              <Button variant="outline" onClick={back}>
                ফিরে যাও
              </Button>
            </>
          )}
        </section>
      ) : result && done ? (
        <section className={s.complete}>
          <div className={s.medal}>
            <BeadMascot illustration mood="level-up" />
          </div>
          <h1 ref={title} tabIndex={-1}>
            দারুণ চেষ্টা, {name}!
          </h1>
          <p>
            {done.title} · {demo ? "ডেমো শেষ" : "ফল জমা হয়েছে"}
          </p>
          {policy.rewards && (
            <p className={s.gold}>
              <Star aria-hidden />
              এই দক্ষতায় {bn(done.stars)} তারা · {bn(done.stars * 10)} কোচ XP
            </p>
          )}
          <div className={s.panel}>
            <h2>
              <ShieldCheck aria-hidden />{" "}
              {demo || policy.guardian ? "অভিভাবকের জন্য" : "আজ যা করেছ"}
            </h2>
            <p>
              {starter[done.index].objective} অনুশীলন করেছে। নিজে প্রথম চেষ্টায়{" "}
              {bn(result.independent)}/{bn(result.trials)}।
            </p>
            <p>
              নির্দেশনা, অনুশীলন বা সংশোধন নিয়ে {bn(result.assisted)}টি · দেখে
              আবার {bn(result.demo)}টি।
            </p>
            <p>{starter[done.index].home}</p>
          </div>
          {result.misses.length > 0 && (
            <p className={s.bravo}>ভুলটা ঠিক করে আবার পেরেছ!</p>
          )}
          {done.runs === 1 && done.passed && (
            <p className={s.bravo}>নতুন দক্ষতা · {done.title}</p>
          )}
          <Button onClick={back}>এরপর · {report.next.title}</Button>
        </section>
      ) : (
        <>
          <div className={s.top}>
            <span lang="en">Smart Abacus Coach</span>
            <span>আজ {bn(report.week[6].count)}টি পাঠ</span>
          </div>
          <h1 tabIndex={-1} ref={title}>
            এসো {name}, একসঙ্গে শিখি!
          </h1>
          {!report.completed && !draft && (
            <p className={s.welcome}>
              আমি তোমার গুটি বন্ধু। আগে দেখো, তারপর গুটি ছুঁয়ে নিজে করো!
            </p>
          )}
          <section className={s.hero}>
            <div className={s.art}>
              <BeadMascot illustration mood="greeting" />
            </div>
            <div>
              <p className={s.eyebrow}>
                {draft
                  ? "অসমাপ্ত পাঠ"
                  : skill.assigned
                    ? "শিক্ষকের কাজ"
                    : skill.revision
                      ? "আরেকবার অনুশীলন"
                      : "আজকের অভিযান"}{" "}
                · প্রায় ৫ মিনিট
              </p>
              <h2>{lesson.title}</h2>
              <p>
                {lesson.objective} · ধাপ {bn(skill.index + 1)}
              </p>
            </div>
            <Button disabled={pending} onClick={() => void start(skill.id)}>
              <Play aria-hidden />
              {pending
                ? "খুলছে…"
                : draft
                  ? "শেখা চালিয়ে যাও"
                  : "অভিযান শুরু করো"}
            </Button>
            {!demo && !draft && policy.minutes === 10 && report.review && (
              <Button
                variant="outline"
                disabled={pending}
                onClick={() => void start(report.review!.id)}
              >
                পুরোনো পাঠ ঝালাই · {report.review.title} · আরও ৫ মিনিট
              </Button>
            )}
            {draft && (
              <Button
                variant="ghost"
                onClick={() => {
                  if (confirm("অসমাপ্ত অংশ মুছে শুরুতে ফিরবে?")) remember();
                }}
              >
                অসমাপ্ত অংশ বাদ দাও
              </Button>
            )}
          </section>
          <Journey
            report={report}
            policy={policy}
            start={(id) => void start(id)}
            busy={pending}
            draft={draft?.lesson}
            demo={demo}
          />
        </>
      )}
    </div>
  );
}
