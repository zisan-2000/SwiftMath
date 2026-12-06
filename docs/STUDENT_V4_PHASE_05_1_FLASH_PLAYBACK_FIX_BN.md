# SwiftMath V4 · Phase 05.1 Flash Anzan technical closeout

## গুরুতর playback defect

`END` feedback mode-এ ০ ms question gap বৈধ। দুই round-এর synthetic attempt-এ দ্বিতীয় round-এর দুটি number slot-এ পুরোনো build **Loading…** দেখিয়েছে। এরপর answer input খুলেছে, দুইটি answer lock হয়েছে এবং fixture-এর সঠিক উত্তর ব্যবহার করলে server **COMPLETED, ১০০%, qualified** save করেছে। শিক্ষার্থী সব number দেখেছেন ধরে নিয়ে grade করার ঝুঁকি থাকায় এটি release-blocking assessment defect ছিল। [Failing browser assertion](../.data/student-v4-phase5/closeout/before.log) · [DOM, server state ও persisted result](../.data/student-v4-phase5/closeout/before.json) · [মূল Phase 05 reproduction](../.data/student-v4-phase5/final-zero-gap.json)

## Root cause ও lifecycle

Existing `flashWindows` zero-gap round-এর `answerEnd` ও পরের round-এর `start` একই সময়ে রাখে। `flashWindowFrame`-এ ঐ boundary-তে সরাসরি `ANSWER_PHASE` থেকে `SHOW_NUMBER` আসে। পুরোনো Student Player পরের sequence স্বাভাবিকভাবে `QUESTION_GAP`-এর state request-এ পেত। Gap না থাকলে শেষ state response-এ আগের round-এর payload ছিল। Client clock ঠিক এগোত, কিন্তু নির্দিষ্ট number frame-এর data ছিল না। পরের `ANSWER_PHASE`-এর sync তখন নতুন round-এর payload এনে input খুলত। [Timing windows](../lib/flash-anzan.ts#L158) · [Phase state ও sync](../components/flash-anzan/flash-student-player.tsx)

## পরিবর্তন

1. Official Start, countdown ও state request একই আছে। আগামী round-এর scheduled number window-এর সর্বোচ্চ ১,০০০ ms আগে, এবং আগের answer window শুরু হওয়ার পরে, Student Player read-only sequence request করতে পারে। Server active Student ও institute scope, active assignment, round identity এবং নিজের clock দিয়ে release time যাচাই করে। Response-এ ওই এক round-এর position ও signed terms থাকে। [Shared release boundary](../lib/flash-anzan.ts#L178) · [Authorized read](../server/flash-anzan.ts#L763) · [Server Action](../app/flash-anzan/actions.ts#L69)
2. Preloaded payload আগের signed number বা answer-lock response থেকে আলাদা থাকে। Player শুধু matching round-এর data scheduled time-এ দেখায়। পুরোনো sync call চললে নতুন phase-এর sync pending থাকে, যাতে আগের round-এর response বর্তমান answer state আটকে না রাখে। Server-এর early response তার clock অনুযায়ী retry সময় জানায়। [Player preload ও phase handling](../components/flash-anzan/flash-student-player.tsx#L256)
3. Number window-এ matching payload না থাকলে Player বিদ্যমান interruption action ব্যবহার করে। Official clock থামে না এবং window বাড়ে না। Per-term visibility, answer submission, scoring, qualification, one-use start permit ও Phase 05 visual design-এর বিদ্যমান নিয়মগুলো বহাল। [Playback safeguard](../components/flash-anzan/flash-student-player.tsx#L276)

### Phase 05.1 scope

- Production code · `app/flash-anzan/actions.ts`, `components/flash-anzan/flash-student-player.tsx`, `lib/flash-anzan.ts`, `server/flash-anzan.ts`।
- Tests · `components/flash-anzan/flash-player.test.ts`, `server/flash-anzan.integration.test.ts`, `scripts/test-flash-anzan-http.mjs`।
- Documentation · এই রিপোর্ট, Phase 05 রিপোর্ট, canonical handover ও progress। Synthetic browser harness এবং traces ignored `.data/`-তে। Database migration বা নতুন dependency লাগেনি।

## যাচাই

- `npx tsc --noEmit` ও local Windows production build পাস। ESLint ০ error ও আগের ৬ warning। Vitest ৬০৩ pass, ০ fail ও ১২৬ configured skip। আগের ৬০১ pass / ১২৫ skip-এর সঙ্গে দুটি Player regression ও একটি আলাদা DB suite case যুক্ত হয়েছে। Windows build script Linux Sharp tracing skip করেছে। [Types](../.data/student-v4-phase5/closeout/types.log) · [ESLint](../.data/student-v4-phase5/closeout/lint.log) · [Vitest](../.data/student-v4-phase5/closeout/unit.log) · [Build](../.data/student-v4-phase5/closeout/build.log)
- Isolated PostgreSQL Flash Anzan suite ৪৩/৪৩। Release-এর ১ ms আগে, release boundary, zero-gap round boundary এবং answer window শুরুতে read checks হয়েছে। একই institute-এর অন্য Student ও foreign actor denied। Direct read-এর ফলে answer lock হয়নি। Terminal attempt নতুন sequence পায়নি। [Integration log](../.data/student-v4-phase5/closeout/database.log)
- Production Flash HTTP acceptance ৫৩/৫৩। আগের ৪৯টি check-এর সঙ্গে early rejection, matching sequence, foreign access denial ও terminal denial যোগ হয়েছে। প্রথম parallel run-এ দ্বিতীয় attempt-এর Q2 answer ২৪,৮০০ ms deadline পার হয়ে ২৪,৯৯৪ ms-এ lock হয়েছিল। Server সেটি blank রেখেছিল। একই assertion ও window রেখে কম load-এ পুনঃপরীক্ষায় পুরো suite পাস। Source DB fingerprint মিলেছে। [HTTP log](../.data/student-v4-phase5/closeout/http.log) · [প্রথম run-এর isolated row observation](../.data/student-v4-phase5/closeout/http-first-observation.json)

### Authenticated browser matrix

- **END · ০ ms gap** · দুই round-এ আগের `Loading…` slots-এ `−15, +5` দেখা গেছে। একই assignment-এ পরপর দুই attempt-এ exact sequence, প্রত্যেক answer lock এবং ১০০% saved result এসেছে। ২০০ ms pace-এর তিন round-এ একই সংখ্যা পরপর দেখানো, zero, signed answer ও মধ্যবর্তী unanswered round যাচাই করেছি। Single-round zero-gap-ও পাস। [Consecutive attempts](../.data/student-v4-phase5/closeout/after-zero-end-two.json) · [দ্বিতীয় round-এর screenshot](../.data/student-v4-phase5/closeout/after-zero-gap-round-two.png)
- **EACH ও positive-gap END** · Pre-existing EACH minimum ৫০০ ms। ৫০০ ms gap-এ তিন round এবং ৭৫০ ms gap-এ এক round-এ শুধু locked round-এর feedback দেখা গেছে। END-এর ১,৭০০ ms gap ও ২,০০০ ms term pace-এ ছয় digit-এর signed terms এবং persisted score সঠিক ছিল। [Browser matrix](../.data/student-v4-phase5/closeout/after.json)
- **CPU, latency ও interruption** · ৩× Chromium CPU throttle, ৬০ ms simulated latency ও preload response-এ ৩২০ ms delay-সহ zero-gap তিন round-এ সম্পূর্ণ sequence ও ১০০% result এসেছে। একই run-এ theme বদল, landscape viewport, Chromium fullscreen ও sound toggle করেছি। Preload request আটকে দিলে দ্বিতীয় round-এর answer window খোলেনি এবং server `INTERRUPTED` ও `qualified=false` save করেছে। [Stress ও withheld response](../.data/student-v4-phase5/closeout/after.json) · [Interrupted screenshot](../.data/student-v4-phase5/closeout/after-zero-withheld.png)
- **Refresh, visibility ও lost response** · Answer save হওয়ার পর response হারালেও **Retry saved state** locked answer দেখিয়েছে। Refresh-এর পর attempt interrupted হয়েছে। Chromium-এ visibility loss event simulate করে server interruption-ও পেয়েছি। ৮৫০ ms one-sided answer response delay-এর positive-gap run-এ দ্বিতীয় round সঠিক ছিল। আগের instrumented preflight timeout এখানে ফেরেনি। সেই পুরোনো timeout-এর কারণ স্বাধীনভাবে নিশ্চিত করা যায়নি। [Network ও refresh](../.data/student-v4-phase5/closeout/final-network-probe.json) · [Visibility loss](../.data/student-v4-phase5/closeout/final-background.json)
- **Privacy** · Active HTML, RSC ও serialized props-এ শুধু প্রথম playback sequence ছিল। পরীক্ষিত END network responses-এ terminal stage-এর আগে grading keys পাওয়া যায়নি। Read-only sequence response সর্বোচ্চ এক round দিয়েছে। Non-owner ও foreign access denial HTTP ও PostgreSQL-এ যাচাই হয়েছে। [Protocol trace](../.data/student-v4-phase5/closeout/after-zero-end-two.json) · [HTTP checks](../.data/student-v4-phase5/closeout/http.log)

প্রথম browser matrix-এর cold-start run-এ initial server sync প্রথম term শেষ হওয়ার পরে পৌঁছেছিল। বিদ্যমান policy server-এ `INTERRUPTED` save করেছে। এই run রাখা হয়েছে। একই zero-gap fixture-এর warmed route-এ দুইটি consecutive attempt পাস করেছে। [প্রথম matrix](../.data/student-v4-phase5/closeout/after.json) · [Repetition](../.data/student-v4-phase5/closeout/after-zero-end-two.json)

### Timing evidence

Chromium `MutationObserver`-এ visible term, round ও writing phase-এর DOM transition record করেছি। Boundary comparison-এর উৎস server state action-এর `startedAt` epoch এবং একই machine-এর browser clock। PostgreSQL-এর `expiresAt - startedAt` দিয়ে official duration মিলিয়েছি। Timing summary server epoch দিয়ে গণনা করা হয়েছে। পুরোনো raw trace-এর `officialOffsetMs` field-এ PostgreSQL parser timezone offset আছে। [Raw browser evidence](../.data/student-v4-phase5/closeout/after.json) · [Corrected timing summary](../.data/student-v4-phase5/closeout/timing-summary.json)

- ১৯টি completed round-এর DOM transition-এর মধ্যে number start ও answer open configured boundary থেকে −৩৭ থেকে +৩৮ ms-এর মধ্যে ছিল। ৮৫০ ms-এর দুই-round fixture-এর official duration ১৪,৬০০ ms। Observed term ৮৩৩–৮৬৮ ms।
- ২০০ ms term ১৯৯–২০৩ ms, ৪৫০ ms term ৪৩৩–৪৬৯ ms, ৫০০ ms term ৫০০–৫০১ ms, ১,০৫০ ms term ১,০৪৫–১,০৭০ ms এবং ২,০০০ ms term ১,৯৯৯–২,০০২ ms। Screenshot-সহ ও screenshot ছাড়া zero-gap attempt দুটিতেই একই term order ও result এসেছে। এগুলো local Chromium DOM ও emulation measurements। [Timing output](../.data/student-v4-phase5/closeout/timing-summary.log)

### আগের phase ও production checks

- Prior assessment browser regressions ১২/১২। Scheduled Exam Start/Resume, same-tab draft, deadline, automatic Results, concurrent submission ও lost response, Practice, Challenge, Review এবং Flash Anzan পাস। Phase 04 closeout browser checks ৭/৭-তে grading privacy, role/institute isolation, PWA offline privacy ও install/push overlay suppression cover হয়েছে। Historical result-এর pass threshold ৭৫% থেকে ৯০% করেও saved verdict, score ও answers বদলায়নি। প্রথম privacy run-এ `ECONNRESET` হয়েছিল। Fresh isolated rerun-এ ৭/৭ ও ০ page error। [Regressions](../.data/student-v4-phase5/closeout/regression/browser-results.json) · [Privacy rerun](../.data/student-v4-phase5/closeout/browser-verification.json) · [Historical result](../.data/student-v4-phase5/closeout/after-history.json)
- Phase 05 responsive ও PWA suite ৪/৪। এর মধ্যে ৫৪টি layout check, institute palette, fullscreen rejection, Flash overlay ও private cache checks আছে। Guest এবং authenticated Student-এর Workbench ও development preview path-এর ১০টি request HTTP ৪০৪। Build client/server output ও চারটি manifest মিলিয়ে ১,৯৩০টি file-এ ছয়টি marker-এর match ০। Original Phase 05 galleries, screenshots ও reproduction traces-এর ৭৬টি hash মিলেছে। [Phase 05 layout/PWA](../.data/student-v4-phase5/closeout/final-layout-pwa.json) · [Isolation ও preserved hashes](../.data/student-v4-phase5/closeout/isolation.json)

## Local preview ও stakeholder review

Branch `main`, HEAD `cae76e1cdb39203a393dbfbf554656a0ab954d78`। Staged change ০। Phase 05-এর আগের working-tree change সংরক্ষিত। Phase 05.1 code, tests ও report working tree-তে আছে। [Starting Git state](../.data/student-v4-phase5/closeout/git-before.txt) · [Final Git state](../.data/student-v4-phase5/closeout/git-final.txt)

1. [Original Phase 05 visual gallery](../.data/student-v4-phase5/review.html) ও [corrected second round](../.data/student-v4-phase5/closeout/after-zero-gap-round-two.png) দেখুন।
2. Local dev server-এ Flash enabled synthetic Student দিয়ে [Training Center](http://localhost:3000/student/flash-anzan) খুলুন। `END`, ০ ms gap-সহ দুই round-এর exercise-এ Preparation, Start ও উভয় round-এর signed number দেখে answer lock করুন।
3. Signed, zero ও blank answer-এর ভিন্ন outcome Results-এ দেখুন। Saved result-এর accuracy requirement ও historical Flash progression যাচাই করুন।

Physical Android/iOS, native virtual keyboard, screen reader, physical mobile fullscreen, low-end hardware এবং বাস্তব PWA install/push delivery **NOT VERIFIED**। Total connection loss-এর সময় interruption server-এ পৌঁছাতে connectivity প্রয়োজন। Local test-এ preload অনুপস্থিত থাকলে Player answer transition বন্ধ করেছে এবং পৌঁছানো interruption server save করেছে।

Phase 05.1 technical closeout যাচাই হয়েছে। Phase 05 stakeholder visual approval বাকি। কোনো commit, push বা deploy করা হয়নি।

## ৬ ডিসেম্বর ২০২৬ · Final acceptance verification

Stakeholder আগের zero-gap playback defect-এর সংশোধন গ্রহণ করেছেন। এই যাচাইতে Phase 05 build `ccYgaLn9knp5eEY4xjNG5` এবং Phase 05.1 build `E_b1I7VRKFtQ577txE6uw` একই ধরনের synthetic assignment দিয়ে আলাদা loopback PostgreSQL-এ চালানো হয়েছে। Test harness ও evidence স্থানীয় `.data/student-v4-phase5/acceptance/`-এ। নিচের status-গুলো final acceptance-এর জন্য প্রযোজ্য।

### PARTIAL · Sequence preload privacy ও assessment fairness

**আগের protocol।** প্রথম sequence countdown থেকেই authorized Student-এর HTML/RSC ও state response-এ যেত। পরের sequence-এর জন্য state query আগের round-এর `answerEnd` পর্যন্ত অপেক্ষা করত। Positive gap-এ এই পুরোনো response number stage খোলার আগেই terms দিতে পারত। ০ ms gap-এ পরের visual start ও আগের answer close একই boundary। [পুরোনো build-এর evidence](../.data/student-v4-phase5/acceptance/before-protocol.json) · [State response selection](../server/flash-anzan.ts#L876)

**সংশোধিত protocol।** পরের round-এর পৃথক read-এর earliest server release হলো আগের round-এর `answerStart` ও পরের round-এর `start − 1,000 ms`-এর মধ্যে যেটি পরে। পুরোনো state response-এর পথও চালু আছে। তাই উভয় পথ মিলিয়ে earliest server-side exposure হলো আগের `answerEnd` ও নতুন release-এর মধ্যে যেটি আগে। দীর্ঘ gap-এ পুরোনো পথ ১,০০০ ms-এরও আগে terms দিতে পারে। এই হিসাব server-এর eligibility boundary। Browser-এ inspect করার সময় response latency-র ওপরও নির্ভর করে। [Shared release calculation](../lib/flash-anzan.ts#L178) · [Server authorization](../server/flash-anzan.ts#L763)

- **END, ০ ms gap।** Official Start থেকে ৯,৮০০ ms-এ আগের answer deadline ও পরের visual start। পুরোনো build-এ প্রথম inspectable response ৯,৮২২ ms-এ এসেছে। নতুন release ৮,৮০০ ms এবং পরীক্ষায় browser response ৮,৮৩২ ms-এ পাওয়া গেছে। অর্থাৎ visual start-এর **৯৬৮ ms আগে**, যখন আগের answer window এখনও খোলা ছিল।
- **EACH, ৫০০ ms gap।** আগের answer deadline ৯,৮০০ ms এবং পরের visual start ১০,৩০০ ms। পুরোনো response ৯,৮০৯ ms-এ এবং সংশোধিত response ৯,৩০৯ ms-এ inspectable ছিল। অর্থাৎ নতুন response visual start-এর **৯৯১ ms আগে** এবং আগের answer deadline-এর **৪৯১ ms আগে**।
- **PASS · Access ও grading key checks।** Browser-এর wall clock ও performance clock এক ঘণ্টা এগিয়েও early requests-এ target sequence ফেরেনি। অনুমোদিত সময়ের repeated read একই round ফেরায়, attempt count বদলায়নি। Non-adjacent round, same-institute অন্য Student, অন্য institute-এর Student, নতুন endpoint দিয়ে answer window শুরু হওয়ার পর replay এবং terminal attempt-এ নতুন sequence read প্রত্যাখ্যাত হয়েছে। Active END-এর response-এ grading key ছিল না। EACH state response প্রথম locked round-এর grading key দেখিয়েছে। নতুন preload payload-এ position ও terms ছিল। [সংশোধিত browser network traces](../.data/student-v4-phase5/acceptance/after-protocol.json)

**Stakeholder সিদ্ধান্ত প্রয়োজন।** দুই mode-এই নতুন sequence পাওয়ার পরে আগের round-এর answer server গ্রহণ করেছে। Signed terms browser-এ পৌঁছালেই authenticated Student network response থেকে সেগুলো inspect করতে পারেন এবং যোগফল বের করতে পারেন। UI নির্ধারিত সময় পর্যন্ত term আড়াল রাখলেও browser-এ পৌঁছানো data সুরক্ষিত হয় না। বিশেষত zero-gap mode-এ এই আগাম exposure assessment fairness-এর জন্য material। বর্তমান preload policy গ্রহণযোগ্য কি না stakeholder-কে স্পষ্ট সিদ্ধান্ত দিতে হবে। Exposure policy বদলানোর প্রস্তাব আলাদা অনুমোদনসাপেক্ষ।

### PASS · Cold-start তুলনা ও attempt allowance

প্রতি build-এ ছয়টি fresh authenticated Chromium context চালানো হয়েছে। দুইটি cold route, দুইটি warmed route, একটি ৩× CPU throttle ও ১১০ ms simulated latency, এবং একটি ৪,১০০ ms initial sync hold। প্রথম cold case-এ process-এর first attempt route ছিল। Test runner official Start PostgreSQL থেকে নিয়েছে। Sync arrival HTTP response headers-এর সময়। প্রথম term ও sequence completeness DOM observation থেকে।

- পাঁচটি স্বাভাবিক, warmed বা throttled run প্রতি build-এ দুই round-এর সব term দেখিয়েছে, দুই answer lock করেছে এবং ১০০%, `COMPLETED`, `qualified=true` save করেছে। আগের build-এ sync arrival +২০৮–১,৬১৯ ms, প্রথম term +২,৯৯২–৩,০৩৩ ms। সংশোধিত build-এ sync arrival +১৯৮–১,১২৯ ms, প্রথম term +২,৯৯০–৩,১৩৩ ms। Scheduled first term +৩,০০০ ms। সংখ্যাগুলো এই host-এর browser measurements, build performance benchmark হিসেবে ব্যবহার করা হয়নি।
- প্রথম term window ছিল +৩,০০০ থেকে +৩,৮৫০ ms। Delayed sync আগের build-এ +৪,৪৭২ ms এবং সংশোধিত build-এ +৪,৫৫০ ms-এ পৌঁছেছে। কোনো term বা answer window খোলেনি। দুটিতেই `INTERRUPTED`, accuracy ০%, `qualified=false` persist হয়েছে। Training Center-এ তিনটির মধ্যে দুইটি attempt অবশিষ্ট ছিল। এই cutoff ও allowance consumption আগের build-এও আছে। [আগের build-এর ছয় run](../.data/student-v4-phase5/acceptance/before-cold.json) · [সংশোধিত build-এর ছয় run](../.data/student-v4-phase5/acceptance/after-cold.json) · [Initial sync cutoff](../components/flash-anzan/flash-student-player.tsx#L219) · [Attempt count](../server/flash-anzan.ts#L1072)

### FAIL · সম্পূর্ণ network loss-এর পরে official outcome

- **PASS · Player safeguard ও confirmed interruption।** শুধু দ্বিতীয় sequence request আটকে দিলে দ্বিতীয় round-এর answer window খোলেনি। Interruption POST server-এ পৌঁছেছে, HTTP response-এ `INTERRUPTED` এসেছে এবং PostgreSQL-এ `qualified=false` save হয়েছে। আগের সঠিক answer-এর কারণে accuracy ৫০% দেখালেও interrupted attempt qualify করেনি। [Selective loss trace](../.data/student-v4-phase5/acceptance/loss.json) · [Player guard](../components/flash-anzan/flash-student-player.tsx#L276)
- **PARTIAL · সংযোগ বিচ্ছিন্ন অবস্থার recovery।** সম্পূর্ণ offline অবস্থায় preload ও interrupt request দুটোই fail করেছে। Player পরের answer window বন্ধ রেখেছে ও Retry control দেখিয়েছে। Server acknowledgement ছিল ০ এবং database `IN_PROGRESS` ছিল, deadline পার হওয়ার পরও যতক্ষণ কোনো finalizing request পৌঁছায়নি। Deadline-এর আগে reconnect-এর run-এ browser document GET-এর পরে interruption POST পৌঁছেছে। Response ও database দুটিতে `INTERRUPTED`, `qualified=false` নিশ্চিত হয়েছে। [Reconnect trace](../.data/student-v4-phase5/acceptance/loss-followup.json)
- **FAIL · Deadline-এর পরে interrupted playback থেকেও qualification।** ৫০% qualification threshold-সহ synthetic exercise-এ প্রথম round-এর সঠিক answer lock হওয়ার পর সংযোগ বিচ্ছিন্ন করেছি। দ্বিতীয় sequence পাওয়া যায়নি এবং দ্বিতীয় answer window DOM-এ খোলেনি। Deadline-এর পরে reconnect-এ সাধারণ document GET আগে পৌঁছেছে। কোনো successful interrupt POST ছাড়াই database `COMPLETED`, ৫০%, `qualified=true` save করেছে। আলাদা পরীক্ষায় একটি authenticated result GET দিয়েও একই official outcome পাওয়া গেছে। প্রথম harness-এর retry locator timeout ও persisted outcome দুটোই রাখা হয়েছে। [প্রথম loss tests](../.data/student-v4-phase5/acceptance/loss.json) · [Request order ও follow-up](../.data/student-v4-phase5/acceptance/loss-followup.json)

Attempt page loader সাধারণ `studentFlashState` read চালায়। Deadline পার হওয়া `IN_PROGRESS` attempt-এ সেই read অবশিষ্ট answers blank lock করে `COMPLETED` finalization চালায়। Qualification persisted correct count এবং rule snapshot থেকে আসে। এই path-এ server জানে না যে client আগেই playback বন্ধ করেছিল। একটি terminal result save হয়ে গেলে পরের interrupt সেটি বদলায় না। Reconnect-এর পর browser কেন document GET করেছিল, তার framework-level trigger আলাদাভাবে isolate করা হয়নি। Server behavior explicit result GET দিয়েও যাচাই হয়েছে। [Page loader](../components/flash-anzan/flash-pages.tsx#L325) · [Finalization order](../server/flash-anzan.ts#L818) · [Qualification](../server/flash-anzan.ts#L557)

**আলাদা fix scope প্রস্তাব।** Server-side expiry ও interruption finalization-এ missing playback ও ইচ্ছাকৃত blank answer-এর পার্থক্য রাখার উপায় নির্ধারণ করতে হবে। Disconnected attempt eligibility এবং আগে পৌঁছানো terminal request-এর arbitration এই scope-এ পড়বে। Browser rendering server থেকে সরাসরি প্রমাণ করা যায় না। Fairness policy গ্রহণ ও recovery fix-এর অনুমোদন আলাদাভাবে প্রয়োজন।

### যাচাইয়ের সীমা ও acceptance

- PostgreSQL suite ৪৩/৪৩ পাস। Deterministic clock-এ release-এর ১ ms আগে deny/early এবং ঠিক boundary-তে allowed। Actual browser traces response inspectability দেখিয়েছে। [Database boundary log](../.data/student-v4-phase5/acceptance/database-boundary.log) · [Exact boundary test](../server/flash-anzan.integration.test.ts#L851)
- **NOT VERIFIED** · Physical Android/iOS, native keyboard, screen reader ও বাস্তব carrier-network behavior। Test-এ local Chromium ও simulated CPU, network delay এবং offline transition ব্যবহার করেছি।
- Working tree-তে existing Phase 05/05.1 implementation আছে। এই acceptance turn-এ শুধু এই Markdown report ও local QA evidence যুক্ত হয়েছে। Targeted verification চলেছে। [Starting Git state](../.data/student-v4-phase5/acceptance/git-before.txt) · [Final Git state](../.data/student-v4-phase5/acceptance/git-after.txt)

**Phase 05 final acceptance বাকি।** Stakeholder-এর preload fairness decision এবং network-loss qualification finding-এর disposition দরকার।

**Phase 05.2 follow-up।** Network-loss qualification finding-এর server-side fix ও পুনঃপরীক্ষা আলাদা রিপোর্টে আছে। Preload fairness সিদ্ধান্ত এখনো বাকি। [Phase 05.2 fix ও evidence](STUDENT_V4_PHASE_05_2_FLASH_FINAL_FIX_BN.md)
