import {
  Check,
  LockKeyhole,
  RotateCcw,
  Star,
  Flag,
  Footprints,
  Medal,
} from "lucide-react";
import type { Report, Policy } from "@/lib/smart-coach/progress";
import { bn } from "@/lib/smart-coach/abacus";
import { Passport } from "./passport";
import s from "./coach.module.css";

export function Journey({
  report,
  policy,
  start,
  busy,
  draft,
  demo,
}: {
  report: Report;
  policy: Policy;
  start: (id: string) => void;
  busy: boolean;
  draft?: string;
  demo: boolean;
}) {
  const earned = report.skills
    .filter((a) => a.runs)
    .sort((a, b) => b.at - a.at);
  return (
    <div className={s.journey}>
      <section>
        <h2>
          <Footprints aria-hidden /> আমার শেখার পথ
        </h2>
        <p>
          {report.skills.length === 7
            ? "প্রথম সাত দিনের অভিযান"
            : "প্রথম অভিযান"}{" "}
          · নিজের গতিতে শেখো
        </p>
        <progress
          className={s.routeProgress}
          max={report.skills.length}
          value={report.completed}
          aria-label="শেষ করা পাঠ"
        />
        <small>
          {bn(report.completed)}/{bn(report.skills.length)} পাঠ শেষ
        </small>
        <ol className={s.path}>
          {report.skills.map((a) => {
            const current = (draft ?? report.next.id) === a.id;
            const Icon = !a.unlocked
              ? LockKeyhole
              : a.revision
                ? RotateCcw
                : a.mastered
                  ? Medal
                  : a.passed
                    ? Check
                    : Flag;
            return (
              <li key={a.id}>
                <button
                  onClick={() => start(a.id)}
                  disabled={!a.unlocked || busy}
                  aria-current={current ? "step" : undefined}
                  data-earned={a.passed}
                >
                  <span>
                    <Icon aria-hidden />
                  </span>
                  <span>
                    {bn(a.index + 1)} · {a.title}
                    <small>
                      {draft === a.id || a.inProgress
                        ? "চলছে"
                        : a.assigned
                          ? "শিক্ষকের কাজ"
                          : current && !a.runs
                            ? "এখানে শুরু"
                            : a.status}
                    </small>
                  </span>
                  {a.stars > 0 && (
                    <strong>
                      <Star aria-hidden />
                      {bn(a.stars)}
                    </strong>
                  )}
                </button>
              </li>
            );
          })}
        </ol>
      </section>
      <aside>
        {report.readyForReview && (
          <p className={s.panel}>
            সাত ধাপই আয়ত্তে! বাস্তব অ্যাবাকাসে শিক্ষককে দেখাও। পরের অনুশীলন
            শুরুর আগে শিক্ষকের পরামর্শ নাও। শিক্ষক বাস্তবে দেখেছেন{" "}
            {bn(report.physicalCount)}টি দক্ষতা।
          </p>
        )}
        {report.completed > 0 && !demo && (
          <details className={s.months}>
            <summary>চার মাসে আমার অনুশীলন</summary>
            {report.months.map((m) => (
              <p key={m.first}>
                {new Date(m.first).toLocaleDateString("bn-BD", {
                  month: "long",
                  year: "numeric",
                  timeZone: "UTC",
                })}{" "}
                · {m.days ? bn(m.days) + " দিন" : "এখনও পাঠ জমা হয়নি"}
              </p>
            ))}
            <small>
              নিজের গতিতে চলো। পরের স্তর নিয়ে শিক্ষকের সঙ্গে কথা বলো।
            </small>
          </details>
        )}
        <section className={s.panel}>
          <h2>{policy.rewards ? "আমার অর্জন" : "যা শিখছি"}</h2>
          {earned.length ? (
            <>
              {policy.rewards && (
                <p className={s.gold}>
                  <Star aria-hidden />
                  {bn(report.stars)} তারা · {bn(report.stars * 10)} কোচ XP
                </p>
              )}
              {policy.rewards && earned.some((a) => a.passed) && (
                <div className={s.badges}>
                  <span>নিজে পেরেছি · প্রথম স্বাধীন চ্যালেঞ্জ</span>
                  {earned.some((a) => a.mastered) && (
                    <span>মনে রেখেছি · আলাদা দিনে দক্ষতা দেখিয়েছি</span>
                  )}
                  {earned.length === 7 && earned.every((a) => a.passed) && (
                    <span>সাত ধাপ · সব পাঠে নিজে পেরেছি</span>
                  )}
                </div>
              )}
              {earned.slice(0, 3).map((a) => (
                <p key={a.id}>
                  <b>
                    {policy.rewards && <Medal size={18} aria-hidden />}{" "}
                    {a.title}
                  </b>
                  <br />
                  {a.mastered
                    ? "আলাদা দিনে নিজে পেরেছ"
                    : a.passed
                      ? "নিজে চ্যালেঞ্জ পেরেছ"
                      : "অনুশীলন শেষ করেছ"}
                </p>
              ))}
            </>
          ) : (
            <p>প্রথম পাঠ শেষ করলে এখানে তোমার কাজ দেখতে পাবে।</p>
          )}
          {policy.rewards && (
            <details>
              <summary>কীভাবে তারা পাব?</summary>পাঠ শেষ করলে একটি, নিজে অন্তত{" "}
              {bn(policy.required)}টি চ্যালেঞ্জ পারলে আরও একটি। আলাদা দিনে
              দক্ষতা ধরে রাখলে তৃতীয়টি। পরে আবার অনুশীলন লাগলেও পাওয়া তারা
              থাকে। তারা গুনে কোচ XP দেখাই। র‍্যাঙ্ক বদলায় না।
            </details>
          )}
        </section>
        {report.completed > 0 && (
          <p className={s.panel}>
            আজকের কাজ বাসার অ্যাবাকাসে দেখাও। তারপর একটু বিরতি নাও।
          </p>
        )}
      </aside>
      {(demo || policy.guardian) && (
        <details className={s.span}>
          <summary>অভিভাবকের জন্য · লার্নিং পাসপোর্ট</summary>
          <Passport report={report} policy={policy} />
        </details>
      )}
    </div>
  );
}
