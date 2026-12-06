# SwiftMath V4 · Phase 05.3 sequence fairness

## পরিবর্তন

নতুন graded Flash attempt-এ পরপর দুটি round-এর মাঝে কমপক্ষে **১,০০০ ms** থাকে। Configured gap বেশি হলে সেটিই ব্যবহৃত হয়। এক round-এর set, শেষ round-এর পরের configured gap ও Teacher Classroom Presentation-এর timing আগের নিয়মে চলে। Student preparation-এ মোট সময়, প্রতি প্রশ্নের answer window ও inter-round gap দেখা যায়। Start eligibility-তে এই মোট সময় দিয়েই assignment-এর due time যাচাই হয়। [Timing](../lib/flash-anzan.ts) · [Start ও eligibility](../server/flash-anzan.ts) · [Preparation](../components/flash-anzan/flash-student-center.tsx)

Dedicated sequence action, state action এবং authenticated HTML/RSC loader একই server boundary মানে। পরের sequence ছাড়া হয় আগের answer deadline এবং পরের playback-এর ১,০০০ ms আগের সময়ের মধ্যে যেটি পরে। আগে answer lock করলেও release boundary এগোয় না। Server clock দিয়ে release ও answer acceptance যাচাই হয়। `END` ও `EACH` grading feedback আগের policy অনুযায়ী আসে। [Server release](../server/flash-anzan.ts) · [Attempt page loader](../components/flash-anzan/flash-pages.tsx) · [Player fallback](../components/flash-anzan/flash-student-player.tsx)

নতুন attempt-এর বর্তমান `ruleSnapshot` JSON-এ minimum gap সংরক্ষিত হয়। Published assignment snapshot ও stored minimum দিয়ে effective windows পুনর্গঠন হয়। `expiresAt` সেই effective timeline-এ নির্ধারিত হয়। পুরোনো attempt-এ নতুন snapshot field অনুপস্থিত থাকায় তার original windows ও deadline বজায় থাকে। কোনো schema migration বা historical result rewrite লাগেনি।

Phase 05.2-এর round acknowledgement ও qualification checks একই রয়েছে। সময়মতো matching sequence না পৌঁছালে পরের answer window খোলে না এবং বিদ্যমান interruption policy চলে। Server সব প্রয়োজনীয় acknowledgement পেলে valid blank ও zero answer আগের scoring নিয়মে গণনা করে।

## যাচাই

- **PASS · Sequence fairness।** Phase 05.2-তে পরের sequence `END`-এ visual start-এর ৯৬৭ ms আগে এবং `EACH`-এ ৯৪৫ ms আগে দেখা গিয়েছিল, আগের answer window তখনও খোলা ছিল। Phase 05.3-এ configured gap ০, ৫০০ ও ১,৭০০ ms-এর production-mode browser run-এ response যথাক্রমে আগের deadline-এর ৬৮, ৬ ও ৭৪৭ ms পরে inspect করা গেছে। Deadline পেরোনোর পরে আগের blank answer পরিবর্তন করা যায়নি। Active HTML, RSC, state action ও dedicated action-এ pre-deadline release পাওয়া যায়নি। পরিবর্তিত client clock, non-adjacent round, দুই unauthorized scope ও terminal replay যাচাই পাস করেছে। [আগের trace](../.data/student-v4-phase5/phase052/after-protocol.json) · [নতুন trace](../.data/student-v4-phase5/phase053/after-protocol.json)
- **PASS · Isolated PostgreSQL ৪৭/৪৭।** Release-এর ১ ms আগে denial এবং boundary-তে availability, বড় gap অপরিবর্তিত থাকা, legacy attempt-এর stored deadline, qualification, progression, concurrent expiry ও idempotent acknowledgement যাচাই হয়েছে। [PostgreSQL log](../.data/student-v4-phase5/phase053/db.log)
- **PASS · Production-mode HTTP ৬২/৬২।** Preparation-এ effective gap, stored deadline, early answer lock-এর পরেও sequence hold এবং valid release-এ দুই path-এর একই result যাচাই হয়েছে। Local source database read-only fingerprint অপরিবর্তিত। [HTTP log](../.data/student-v4-phase5/phase053/http.log) · [Checks](../.data/flash-http-1796542133669/results.json)
- **PASS after retest · Authenticated Flash playback।** প্রথম matrix-এ ৮/৯। দুইটি consecutive attempt, configured ০, ৫০০ ও ১,৭০০ ms gap, ২০০ ms term pace, `END` ও `EACH` feedback, signed, blank ও zero answer এবং latency ও CPU stress cover হয়েছে। দুই delivery path আটকে দিলে পরের round-এর answer window খোলেনি। প্রথম matrix-এ single-round `EACH`-এ একবার expected `7`-এর বদলে blank save হয়েছিল। কারণ নিশ্চিত হয়নি। Lock-এর আগে input value এবং actual answer request যাচাইসহ একই scenario তিনবার চালিয়ে ৩/৩-এ `7` persist হয়েছে। [প্রথম matrix](../.data/student-v4-phase5/phase053/after.json) · [Focused retest](../.data/student-v4-phase5/phase053/after-each-single.json) · [Second round screenshot](../.data/student-v4-phase5/phase053/after-zero-gap-round-two.png)
- **PASS after retest · Network loss ও reconnect ৩/৩।** Deadline-এর আগে reconnect, deadline-এর পরে reconnect ও অন্য tab থেকে প্রথম result read-এ `INTERRUPTED`, ৫০%, `qualified=false` এবং একটিই used attempt persist হয়েছে। Offline অবস্থায় second-round answer window খোলেনি। প্রথম harness gap-state error দেখামাত্র interrupt POST খুঁজেছিল। নতুন gap-এ error আগে দেখা যায়। নির্ধারিত পরের number window পর্যন্ত অপেক্ষা করার পর interruption check পাস করেছে। [প্রথম run](../.data/student-v4-phase5/phase053/loss-followup-first.json) · [Retest](../.data/student-v4-phase5/phase053/loss-followup.json)
- **PASS · TypeScript, ESLint, Vitest ও production build।** ৬০৪ passed, ০ failed, ১৩০ configured skip। ESLint-এ ০ error ও আগের ৬ warning। Windows production build `P1ou7wE4bRmM1rcOxCKFM` পাস করেছে। [TypeScript](../.data/student-v4-phase5/phase053/types.log) · [ESLint](../.data/student-v4-phase5/phase053/lint.log) · [Vitest](../.data/student-v4-phase5/phase053/unit.log) · [Build](../.data/student-v4-phase5/phase053/build.log)
- **PASS · Previous-phase browser regression ১২/১২, PWA ও responsive ৪/৪।** Exam result recovery, Practice, Challenge, Review, offline private data handling ও install/push prompt flow যাচাই হয়েছে। Bundle scan-এ ছয়টি synthetic marker-এর match ০, ১০টি development-route request-এ HTTP ৪০৪, আগের Phase 05-এর ৭৬টি evidence hash অপরিবর্তিত। [Browser regression](../.data/student-v4-phase5/phase053/regression/browser-results.json) · [PWA](../.data/student-v4-phase5/phase053/final-layout-pwa.json) · [Isolation](../.data/student-v4-phase5/phase053/isolation.json)

## সীমাবদ্ধতা

Release-এর পরে browser response থেকে পুরো sequence visual presentation-এর আগে inspect করা যায়। বর্তমান নিয়মে সেই সুযোগ সর্বোচ্চ ১,০০০ ms এবং তখন আগের round-এর answer window server-এ বন্ধ। Browser rendering বা শিক্ষার্থীর দেখা server সরাসরি প্রমাণ করতে পারে না।

রোলআউটের সময় যেসব পুরোনো attempt-এর gap ১,০০০ ms-এর কম, তাদের official সময়সূচি আগের মতোই থাকবে এবং server-এর নতুন release boundary প্রযোজ্য হবে। ফলে sequence দেরিতে পৌঁছালে বিশেষত পুরোনো ০ ms attempt interrupt হতে পারে। বিদ্যমান attempt শেষ হওয়ার পর release করলে এই ঝুঁকি এড়ানো যায়।

**NOT VERIFIED।** Physical Android/iOS, native assistive technology, বাস্তব carrier network ও Linux runtime। Browser evidence local Chromium থেকে। Windows build-এ বিদ্যমান Linux Sharp verification gate skip হয়েছে।

## Closeout

৬ ডিসেম্বর ২০২৬-এর local acceptance-এ sequence fairness ও network-loss qualification checks সম্পন্ন হয়েছে। Phase 05 stakeholder visual approval বাকি। Production data ও deployments untouched। Commit, push বা Phase 06 শুরু করা হয়নি। [Working-tree evidence](../.data/student-v4-phase5/phase053/git-final.txt)
