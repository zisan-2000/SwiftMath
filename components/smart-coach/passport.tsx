import { starter } from "@/lib/smart-coach/lessons";
import { bn } from "@/lib/smart-coach/abacus";
import type { Report, Policy } from "@/lib/smart-coach/progress";
import s from "./coach.module.css";

const date = (at: number) =>
  new Date(at).toLocaleDateString("bn-BD", {
    timeZone: "Asia/Dhaka",
    day: "numeric",
    month: "short",
  });
export function Passport({
  report: r,
  policy: p,
}: {
  report: Report;
  policy: Policy;
}) {
  const seconds = r.week.reduce((n, w) => n + w.seconds, 0);
  const total = (key: "count" | "independent" | "trials" | "assisted") =>
    r.week.reduce((n, w) => n + w[key], 0);
  const skills = r.skills.filter((a) => a.runs || a.teacher || a.inProgress);
  const revise = skills.filter((a) => a.revision);
  return (
    <article lang="bn" className={s.coach}>
      <div className={s.pass}>
        <section className={s.panel}>
          <h2>শেষ সাত দিনের শেখা</h2>
          <p>
            {date(r.now - 6 * 86400000)} – {date(r.now)} · ঢাকা
          </p>
          <p>
            শেষ করা পাঠ {bn(total("count"))}টি · সক্রিয় অনুশীলন প্রায়{" "}
            {bn(Math.floor(seconds / 60))} মিনিট {bn(seconds % 60)} সেকেন্ড
          </p>
          {total("count") ? (
            <p>
              ইশারা ছাড়া প্রথম চেষ্টায় {bn(total("independent"))}/
              {bn(total("trials"))} চ্যালেঞ্জ। নির্দেশনা, সংশোধন বা অনুশীলনসহ
              অন্য কাজ {bn(total("assisted"))}টি।
            </p>
          ) : (
            <p>এই সময়ে কোনো পাঠ জমা হয়নি।</p>
          )}
          <ol className={s.week}>
            {r.week.map((w) => (
              <li key={w.date}>
                <strong>{bn(w.count)}</strong>
                <i
                  style={{
                    height:
                      4 +
                      (40 * w.count) /
                        Math.max(1, ...r.week.map((x) => x.count)),
                  }}
                />
                {bn(new Date(w.date * 86400000).getUTCDate())}
              </li>
            ))}
          </ol>
          <small>
            ওপরের সংখ্যা পাঠের সংখ্যা, নিচে তারিখ। কেবল জমা হওয়া পাঠের আনুমানিক
            সময়।
          </small>
        </section>
        <section className={s.panel}>
          <h2>বাসায় পরের কাজ</h2>
          <p>{r.next.title} · প্রায় ৫ মিনিট</p>
          <p>{starter[r.next.index].home}</p>
          {r.next.assigned && <p>শিক্ষকের দেওয়া অনুশীলন</p>}
          {p.minutes === 10 && r.review && (
            <p>আরও ৫ মিনিট সময় হলে · {starter[r.review.index].home}</p>
          )}
          {r.readyForReview && (
            <p>
              সাতটি ডিজিটাল দক্ষতা আয়ত্তে। পরের স্তরের আগে শিক্ষককে বাস্তব
              অ্যাবাকাসে দেখান।
            </p>
          )}
          {revise.length > 0 && (
            <p className={s.warning}>
              আরও অনুশীলন দরকার · {revise.map((a) => a.title).join(", ")}
            </p>
          )}
          <small>
            ডিজিটাল ফল দিয়ে হাতের কৌশল যাচাই করা যায় না। বাস্তব অ্যাবাকাসের
            পর্যবেক্ষণ আলাদা।
          </small>
        </section>
      </div>
      <details className={s.months}>
        <summary>চার মাসের অনুশীলন · ঢাকা</summary>
        <p>
          জমা দেওয়া পাঠের দিন ও সংখ্যা। পুরোনো সংস্করণসহ সব পাঠ গণনায় আছে।
        </p>
        {r.months.map((m) => (
          <p key={m.first}>
            {new Date(m.first).toLocaleDateString("bn-BD", {
              month: "long",
              year: "numeric",
              timeZone: "UTC",
            })}{" "}
            ·{" "}
            {m.days
              ? bn(m.days) + " দিন, " + bn(m.lessons) + "টি পাঠ"
              : "পাঠ জমা হয়নি"}
          </p>
        ))}
      </details>
      <h2>দক্ষতার প্রমাণ</h2>
      <p>
        বর্তমান ধাপ · {r.next.title} ({bn(r.next.index + 1)}/{bn(p.count)})
      </p>
      {r.archived.map((a) => (
        <p key={a.label}>
          আগের বা বর্তমানে বন্ধ পাঠ · {a.label} · {bn(a.count)} বার শেষ। বর্তমান
          দক্ষতায় গণনা হয়নি।
        </p>
      ))}
      {skills.length === 0 ? (
        <p>এখনও পর্যাপ্ত তথ্য নেই। প্রথম পাঠের পর ফল দেখা যাবে।</p>
      ) : (
        <>
          <p>
            {bn(r.completed)}টি ভিন্ন পাঠ শেষ · নিজে দেখিয়েছে{" "}
            {bn(skills.filter((a) => a.passed).length)}টি · আয়ত্তে{" "}
            {bn(skills.filter((a) => a.mastered).length)}টি
          </p>
          <p>
            প্রতি দক্ষতার শেষ ৫টি পর্যন্ত পাঠের ফল। নিজে অর্থ প্রথম চেষ্টায়
            কোনো ইশারা ছাড়া।
          </p>
          {skills.map((a) => (
            <section className={s.skill} key={a.id}>
              <h3>{starter[a.index].objective}</h3>
              {a.inProgress && (
                <p>পাঠ শুরু হয়েছে। জমা দেওয়ার পর নতুন ফল দেখা যাবে।</p>
              )}
              {a.runs > 0 && (
                <>
                  <p>
                    {a.revision
                      ? "আরও অনুশীলন"
                      : a.mastered
                        ? "আয়ত্তে"
                        : a.passed
                          ? "নিজে করতে পেরেছে"
                          : "অনুশীলন করেছে"}{" "}
                    · শেষবার {date(a.at)}
                  </p>
                  <div className={s.meter}>
                    <i
                      style={{ width: (100 * a.independent) / a.trials + "%" }}
                    />
                  </div>
                  <p>
                    নিজে {bn(a.independent)}/{bn(a.trials)} চ্যালেঞ্জ (
                    {bn(Math.round((100 * a.independent) / a.trials))}%)
                  </p>
                  <p>
                    {a.support ? (
                      <>
                        সঙ্গে করেছে {bn(a.support.guided)}টি · অনুশীলন{" "}
                        {bn(a.support.practice)}টি · ইশারায়{" "}
                        {bn(a.support.hinted)}টি · সংশোধন করে{" "}
                        {bn(a.support.corrected)}টি
                      </>
                    ) : (
                      <>নির্দেশনা, অনুশীলন বা সংশোধন নিয়ে {bn(a.assisted)}টি</>
                    )}{" "}
                    · দেখার পর {bn(a.demo)}টি · সহায়তা পেয়েছে {bn(a.hints)}টি
                    কাজে
                  </p>
                  {a.mistakes.length > 0 && (
                    <p>আবার দেখে নিন · {[...new Set(a.mistakes)].join(", ")}</p>
                  )}
                  {a.history.length > 1 ? (
                    <p>
                      একই দক্ষতায় নিজে করার ফল ·{" "}
                      {[...a.history]
                        .reverse()
                        .map(
                          (h) =>
                            date(h.at) +
                            " (" +
                            bn(h.correct) +
                            "/" +
                            bn(h.total) +
                            ", সহায়তা " +
                            bn(h.hints) +
                            ")",
                        )
                        .join(" → ")}
                    </p>
                  ) : (
                    <small>পরিবর্তন বোঝার জন্য আরও অনুশীলন দরকার।</small>
                  )}
                </>
              )}
              {a.teacher?.physical ? (
                <p>
                  বাসার বা ক্লাসের অ্যাবাকাসে শিক্ষক নিশ্চিত করেছেন ·{" "}
                  {date(a.teacher.physical)}
                </p>
              ) : null}
              {a.teacher?.note && <p>শিক্ষকের কথা · {a.teacher.note}</p>}
            </section>
          ))}
          <small>
            আয়ত্তের জন্য অন্তত {bn(p.days)}টি আলাদা দিনে নিজে সফল হওয়া, ৩
            ধরনের উদাহরণ, সাম্প্রতিক চ্যালেঞ্জে অন্তত {bn(p.accuracy)}% সঠিক এবং
            শেষবার পুনরভ্যাসের প্রয়োজন না থাকা জরুরি।
          </small>
        </>
      )}
    </article>
  );
}
