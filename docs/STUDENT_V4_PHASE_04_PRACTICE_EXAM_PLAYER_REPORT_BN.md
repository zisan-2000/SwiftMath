# SwiftMath V4 · Phase 04 Practice & Exam Player

Phase 03-এর অনুমোদনের পর `/student/practice/[sessionId]`-এর Player এবং Results Mathematics Atelier V4-এ পুনর্গঠন করা হয়েছে। একই worksheet-এ উত্তর লেখা, নির্দিষ্ট প্রশ্নে যাওয়া, progress দেখা ও submit করা যায়। Results-এ saved verdict ও accuracy আগে দেখা যায়। পরের ধাপে আছে answer review এবং অনুমোদিত action।

- **Preview** · `npm run dev` চালিয়ে Student হিসেবে [Practice Center](http://localhost:3000/student/practice) থেকে একটি Practice শুরু বা resume করুন। Scheduled Exam-এর জন্য [Student Dashboard](http://localhost:3000/student) থেকে **Start exam** বা **Resume exam** ব্যবহার করুন। Submit করলে একই attempt URL-এ Results খুলবে।
- **Visual review** · [আগে–পরে gallery](../.data/student-v4-phase4/review.html) · [সংরক্ষিত baseline](../.data/student-v4-phase4/index.html)
- **Development studies** · [Precision](http://localhost:3000/dev/design-system/student-v4/player?direction=precision) · [Interactive Studio](http://localhost:3000/dev/design-system/student-v4/player?direction=studio) · [Editorial](http://localhost:3000/dev/design-system/student-v4/player?direction=editorial)

## আগের অভিজ্ঞতা

- Active session-এ focus shell, sticky timer, native numeric input, ± sign ও Enter দিয়ে পরের field-এ যাওয়ার ব্যবস্থা ছিল। ১০ প্রশ্নের mobile Challenge-এ প্রশ্নে সরাসরি যাওয়ার control ছিল না। নির্দিষ্ট unanswered question খুঁজতে worksheet scroll করতে হতো। [Challenge baseline](../.data/student-v4-phase4/screenshots/challenge-active-dark.png) · [Desktop Exam baseline](../.data/student-v4-phase4/screenshots/exam-active-desktop.png)
- হারানো response-এ server receipt দিয়ে result recovery কাজ করত। Network retry message উপরে এবং action একেবারে নিচে ছিল। [Network recovery baseline](../.data/student-v4-phase4/screenshots/failed-request-draft-retained.png)
- Level-up banner score-এর আগে থাকায় ৩৯০ px Results capture-এ accuracy অনেকটা নিচে সরে যেত। Answer review-এ blank ও incorrect আলাদা করে filter করা যেত না। [Results baseline](../.data/student-v4-phase4/screenshots/exam-saved-results.png)
- পুরোনো Player ও Results production build-এ ১২টি preflight scenario পাস করেছিল। এর মধ্যে Resume Exam, same-tab draft, timeout, হারানো response, concurrent submit এবং Flash Anzan ছিল। [Baseline test results](../.data/student-v4-phase4/preflight-results.json)

## তিনটি composition study

1. **Precision Mathematics Workspace** · Full-width worksheet, compact timer ও একই সারিতে প্রশ্ন ও answer control। Desktop-এ expression-এর জন্য সবচেয়ে বেশি জায়গা পাওয়া গেছে। [Desktop](../.data/student-v4-phase4/studies/precision-1440.png) · [Mobile](../.data/student-v4-phase4/studies/precision-390.png)
2. **Interactive Practice Studio** · Desktop-এ পৃথক question navigator, mobile-এ selectable question strip। Answered ও unanswered দ্রুত বোঝা যায়। [Desktop](../.data/student-v4-phase4/studies/studio-1440.png) · [Mobile](../.data/student-v4-phase4/studies/studio-390.png)
3. **Editorial Focus Workspace** · খোলা worksheet ও score-first result preview। Mobile layout-এ ব্যবহারকারীকে navigator পর্যন্ত যেতে বেশি scroll করতে হয়। [Desktop](../.data/student-v4-phase4/studies/editorial-1440.png) · [Mobile](../.data/student-v4-phase4/studies/editorial-390.png)

চূড়ান্ত Player-এ Precision-এর worksheet, Studio-এর numbered navigation এবং Editorial-এর score ও ফলাফলের hierarchy নিয়েছি। Mobile preview-তে question chip দুই সারি নিচ্ছিল। সরু screen-এ navigator-এর নিজস্ব এক সারির scroll দিয়ে প্রথম প্রশ্ন আগেই দৃশ্যমান করেছি।

## Player

- **Mode** · Standard-এ timed set ও pass target। Challenge-এ amber label ও Challenge-এর কার্যকর pass target। Review-এ mint label এবং untimed state। Scheduled Exam-এ exam title, one-attempt copy ও official remaining time। 
- **Expression** · `PracticeExpression` integer addition, subtraction, multiplication, division এবং mixed expressions-এ Geist Mono ও tabular numerals ব্যবহার করে। সাধারণ operator screen reader-এর জন্য কথায় বলা হয়। অপরিচিত bank prompt মূল আকারে থাকে। দীর্ঘ expression সরু viewport-এ wrap করে।
- **Numeric input** · Native `inputMode="numeric"`, hardware keyboard, ± sign control, zero ও existing validation ব্যবহৃত হয়। Enter পরের field-এ focus দেয়। Mobile-এ নিজস্ব keypad যোগ করলে একই screen-এ প্রশ্ন, দুটি input পদ্ধতি ও submit control-এর জন্য আরও জায়গা লাগত। তাই native keyboard ও sign control রেখেছি।
- **Progress ও navigation** · Answered এবং unanswered count, current question, accessible chip labels ও `Go to submit` action আছে। দীর্ঘ set-এ question navigator প্রয়োজনমতো খুলতে হয়। Chip থেকে answer field-এ focus যায়। Mobile keyboard খুললে active field-এর জন্য existing visual-viewport scroll guard কাজ করে।
- **Deadline ও submission** · Countdown original server deadline ব্যবহার করে। শেষ ১০ সেকেন্ডে static urgency ও একবারের announcement আছে। Submission, retry, receipt check এবং saved status-এর আলাদা copy আছে। Saved receipt নিশ্চিত হলে draft clear হয়ে existing native Results navigation চলে। Assessment URL-এ install ও push setup sheet বন্ধ থাকে।

## Saved Results

- **Official outcome** · Passed, Not passed বা Time expired প্রথমেই দেখা যায়। Failed attempt-এ blank থাকলে Incomplete attempt চিহ্ন আছে। Accuracy, correct answers, pass target ও পাওয়া গেলে server timestamps থেকে Time taken দেখা যায়।
- **Level-up** · Server-এর `leveledUp` নিশ্চিত হলে score-এর পরে milestone দেখায়। Assigned current level পাওয়া গেলে সেটিকে **Current practice level** হিসেবে দেখায়।
- **Result actions** · Mode অনুযায়ী বিদ্যমান retry action, Review answers ও Practice Center আছে। Exam result-এর primary action Dashboard।
- **Answer review** · Authorized saved answers থেকে All, Correct, Incorrect ও Unanswered filter চলে। Blank এবং zero আলাদা। আটটি করে review row খুলে দেখা যায়। Active response-এর question payload কেবল ID, index ও prompt বহন করে।

## পরিবর্তিত ফাইল

- `app/student/practice/[sessionId]/page.tsx` ও `loading.tsx` · mode context, নিরাপদ live payload, result composition ও worksheet loading state।
- `components/student/practice-runner.tsx`, `practice-focus-shell.tsx` ও `practice-assessment.css` · countdown ও progress presentation, numbered navigation, answer controls এবং responsive styles।
- `components/student/practice-expression.tsx` ও `practice-expression.test.ts` · visual/spoken formatting।
- `components/student/practice-result.tsx`, `practice-answer-review.tsx`, `practice-answer-review.test.ts` ও `level-up-celebration.tsx` · saved-result composition ও review। আলাদা পুরোনো `practice-retry-prompt.tsx` সরিয়ে তার feedback result summary-তে আনা হয়েছে।
- `components/pwa/student-install-prompt-loader.tsx` ও `student-pwa-prompt-surface.tsx` · assessment route-এ modal suppression।
- `app/dev/design-system/student-v4/player/` · তিনটি development study।

## যাচাই

- **Toolchain** · `npx tsc --noEmit` ও স্থানীয় Windows production build সফল। ESLint-এ ০ error এবং আগে থেকেই থাকা ৬ warning। `npm test -- --maxWorkers=2`-এ ৬০০ pass, ০ fail এবং ১২২ configured skip। Windows-এ Linux Sharp trace check skip হয়েছে। [Vitest log](../.data/student-v4-phase4/tests.log) · [ESLint log](../.data/student-v4-phase4/lint.log) · [Build log](../.data/student-v4-phase4/build.log)
- **PostgreSQL integration** · Isolated database runner-এ Student Practice ৩/৩ ও Flash Anzan ৩৯/৩৯ পাস। Runner-এর আগে ও পরে local source fixture fingerprint মিলে গেছে। [Integration evidence](../.data/student-v4-phase4/integration-tests.log)

- **Responsive ও accessibility** · Player ও Results, প্রতিটিতে ৩২০, ৩৭৫, ৩৯০, ৪৩০, ৭৬৮, ১০২৪, ১২৮০, ১৪৪০ ও ১৯২০ px Light এবং Dark-এ দেখা হয়েছে। ৩৬টি layout check-এ horizontal overflow পাওয়া যায়নি। Keyboard/input controls, ৪৪ px touch targets, ২০০% CSS zoom, landscape, ৭২ প্রশ্নের set, ছয়টি institute palette এবং simulated keyboard সংকোচনে focused field দেখা গেছে। নির্বাচিত WCAG 2.2 AA rules দিয়ে ২৮টি axe scan-এ ০ violation। [Browser evidence](../.data/student-v4-phase4/visual-verification.json)
- **Authenticated Player ও Results** · ১০টি browser scenario পাস। Signed ও zero entry, keyboard focus, original deadline, draft restore, unauthorized cross-institute attempt denial, protected active response, filters, loading এবং PWA offline fallback পরীক্ষা হয়েছে। Assessment-এ install overlay বন্ধ ছিল এবং Practice Center থেকে install sheet আগের মতো খোলা গেছে। Development study production build-এ HTTP ৪০৪ দিয়েছে। Loading assertion-এ দুটি streamed copy মেলায় visible fallback-এ assertion দিয়ে পুনঃপরীক্ষা করেছি।
- **Assessment stability** · ১২টি scenario পাস। Standard, Challenge, Review এবং Scheduled Exam start থেকে saved Results। Resume Exam, ২ সেকেন্ড response delay, response হারানোর পর receipt check, draft রেখে retry, concurrent start-এ একটি attempt, conflicting submit-এ একটি saved verdict এবং দুই tab-এ automatic Results। Auto-submit grace window-এর ভেতরে Completed ও বাইরে Expired ফল দিয়েছে। Standard level-up এবং Flash Anzan saved result যাচাই হয়েছে। [Assessment regression](../.data/student-v4-phase4/regression/browser-results.json)
- **Exam repeat** · নতুন scheduled attempts দিয়ে concurrent start ও Resume, হারানো response, এবং conflicting submission আবার চালিয়ে ৩/৩ পাস। Browser verification, assessment regression ও repeat-এ page exception ০। [Repeated exam checks](../.data/student-v4-phase4/regression/browser-repeat.json)
- **Gallery** · Baseline, studies এবং production-build capture মিলিয়ে ৫৭টি screenshot। Mobile gallery এবং full-resolution screenshot navigation Chromium-এ খোলা হয়েছে। [Visual review](../.data/student-v4-phase4/review.html)

## Design quality

- **Visual craftsmanship · ১৩/১৫** · Player-এর steady worksheet ও Results-এর score-first panel একই type ও surface ব্যবহার করে। [Desktop player](../.data/student-v4-phase4/after/player-light-1440.png)
- **Mathematical readability · ১৪/১৫** · Signed integers, ×, ÷ ও mixed formats align করে। দীর্ঘ multi-term expression ৩২০ px-এ wrap করেছে। [Mobile player](../.data/student-v4-phase4/after/player-light-390.png)
- **Answer ergonomics · ১৩/১৫** · Native numeric input, sign toggle, Enter, draft ও direct jump পরীক্ষা হয়েছে। বাস্তব mobile keyboard পরীক্ষা বাকি।
- **Focus ও hierarchy · ৯/১০** · Focus shell-এ compact timer/count ও নির্দিষ্ট question navigation। Submission action-এ সরাসরি যাওয়া যায়।
- **Results ও feedback · ৯/১০** · আগে verdict ও accuracy, পরে progression। Filter-এ unanswered ও incorrect আলাদা। [Dark Results](../.data/student-v4-phase4/after/result-dark-390.png)
- **Originality · ৮/১০** · Mathematics Atelier typography, institute palette এবং existing geometric milestone art।
- **Responsive · ৯/১০** · Player ও Results desktop, tablet, mobile, landscape ও simulated zoom-এ দেখা হয়েছে।
- **Accessibility · ৮/১০** · Text status, spoken expression, focus navigation ও live submission announcements আছে। Physical assistive-technology QA বাকি।
- **Motion ও performance · ৪/৫** · Timer-এর সঙ্গে decorative animation নেই। Review rows progressive disclosure-এ আসে। Low-end-device profile বাকি।

**মোট · ৮৭/১০০।**

## যাচাইয়ের সীমা

- Physical Android/iOS, screen reader ও low-end performance **NOT VERIFIED**। Browser resize/zoom এবং simulated mobile viewport স্থানীয় Chromium-এ করা হয়েছে।
- Historical result-এ pass target বিদ্যমান level metadata থেকে আসে। Level-up outcome persisted flag থেকে আসে, আর **Current practice level** বর্তমান profile value। 
- Phase 04 stakeholder visual review-এর জন্য প্রস্তুত। Phase 05 আলাদা অনুমোদনের বিষয়। সব যাচাই স্থানীয় isolated database ও synthetic accounts দিয়ে করা হয়েছে।

## ৬ ডিসেম্বর ২০২৬ · Phase 04 final verification ও closeout

এই অংশের findings উপরের implementation report-এর পরের অবস্থা। পরিবর্তন historical Results-এর তথ্য ও retry control-এ সীমিত। Grading, deadline, receipt reconciliation ও native Results navigation-এর server behavior বিদ্যমান আছে।

### ১ · Historical Results integrity

- `PracticeSession`-এ official `status`, `passed`, `accuracy`, `correctCount`, `leveledUp`, `startedAt` ও `submittedAt` সংরক্ষিত। Per-question answer ও correctness-ও saved। Immutable historical pass threshold বা তখনকার unlocked-level ID এই attempt-এ নেই। Time taken server-এর দুই timestamp থেকে আসে। Current practice level profile assignment থেকে আসে। [Schema](../prisma/schema.prisma#L1055) · [Result query](../server/practice.ts#L187)
- দুই isolated production build-এই চারটির তিনটি সঠিক দিয়ে Standard Practice submit করেছি। Original threshold ৭৫%, saved accuracy ৭৫% এবং result Passed। পরে level threshold ৯০% করে একই attempt খুলেছি। পুরোনো build-এ Passed-এর পাশে ৯০% pass target দেখা গেছে। Closeout build-এ historical target-এর field ও threshold-নির্ভর feedback বাদ গেছে। দুই build-এই edit-এর আগে ও পরে score, verdict, timestamps, level-up flag ও graded answers একই ছিল। [আগের reproduction](../.data/student-v4-phase4-closeout/before-history.json) · [Closeout verification](../.data/student-v4-phase4-closeout/after-history.json) · [আগের screenshot](../.data/student-v4-phase4-closeout/before-history-reopened.png) · [Closeout screenshot](../.data/student-v4-phase4-closeout/after-history-reopened.png)
- পরীক্ষায় attempt-এর সময় যে level unlock হয়েছিল, পরে profile-এ অন্য level assign করেছি। Result-এ saved level-up milestone এবং **Current practice level** আলাদা দেখা গেছে। **Continue practice** বর্তমান assignment-এর action। এই কাজের জন্য schema migration লাগেনি।

### ২ · Assessment data privacy

Standard, Challenge, Review ও Scheduled Exam-এর active production responses-এ HTML, `text/x-component` RSC stream, serialized question props, DOM এবং browser network body দেখেছি। Question payload-এ কেবল `id`, `index` ও `prompt` ছিল। Known synthetic answer value ও answer-grading fields পরীক্ষিত active responses-এ পাওয়া যায়নি। Browser প্রতি mode-এ ২৩টি text response body পরীক্ষা করেছে।

Completed answer review চারটি mode-এই attempt owner খুলেছেন। একই institute-এর অন্য Student এবং অন্য institute-এর Student-এর জন্য ১৬টি HTML/RSC response ও ৮টি rendered route পরীক্ষা করেছি। কোনো response-এ private answers বা Results পাওয়া যায়নি। Streamed not-found-এর ক্ষেত্রে response body ও rendered UI দিয়েও access denial যাচাই করেছি। [Browser verification](../.data/student-v4-phase4-closeout/browser-verification.json)

### ৩ · Submission, retry ও Phase 01.1

- ১২টি authenticated assessment regression পাস। Resume Exam original deadline ও draft রেখেছে। দুই সেকেন্ড delay-এ pending state দেখা গেছে এবং একবার submit হয়েছে। Commit-এর পর response হারালে existing read-only receipt দিয়ে Results খুলেছে। Commit-এর আগে failure-এ draft রেখে manual retry হয়েছে। Server grace window-এর ভেতরে auto-submit Completed এবং বাইরে Expired হয়েছে। Concurrent start একটি attempt ব্যবহার করেছে। Conflicting submits-এর পর দুই tab-এ একই official grade ও saved answers দেখা গেছে। Standard, Challenge, Review ও Flash Anzan flow-ও পাস। [Assessment regression](../.data/student-v4-phase4-closeout/regression/browser-results.json)
- Scheduled Exam Results-এ retake ছিল না। Eligible Review ও Challenge action ব্যবহার করে নতুন attempt শুরু হয়েছে। Start permission absent, current level unassigned/archived বা unfinished attempt থাকলে Results-এর retry control লুকানো ছিল। Read-only review access বজায় আছে। [Retry evidence](../.data/student-v4-phase4-closeout/browser-verification.json)
- TypeScript ও local Windows production build পাস। ESLint-এ ০ error ও আগের ৬ warning। পাঁচটি focused test file-এ ২৬ পাস, ০ ফেল। প্রথম Vitest run-এ একটি worker startup timeout হয়েছিল। Single-worker rerun-এ পাঁচটি file-ই পাস। সাতটি closeout এবং ১২টি assessment regression browser check-এ page exception ছিল ০। [TypeScript log](../.data/student-v4-phase4-closeout/types.log) · [ESLint log](../.data/student-v4-phase4-closeout/lint.log) · [Focused tests](../.data/student-v4-phase4-closeout/focused-tests.log) · [Build log](../.data/student-v4-phase4-closeout/build.log)

### ৪ · Shared PWA

Assessment route-এ install ও push follow-up overlay বন্ধ ছিল। Practice Center-এ simulated `beforeinstallprompt` callback এবং simulated standalone mode-এ notification setup prompt কাজ করেছে। Prompt থেকে `/account#browser-push` খুলেছে এবং account notification preference পরিবর্তন refresh-এর পরও ছিল। Player ও Results offline navigation দুটিই offline fallback দেখিয়েছে। Cache Storage-এ private assessment entry ছিল ০ এবং reconnect-এর পর route আবার খুলেছে। পাঁচটি Student ও চারটি staff route-এর smoke check পাস। বাস্তব OS install dialog, Push subscription ও external push delivery **NOT VERIFIED**। [PWA ও offline evidence](../.data/student-v4-phase4-closeout/browser-verification.json)

### ৫ · Production isolation

Fresh Windows production build-এর `.next/static`-এ ১০৪টি file, `.next/server`-এ ১,৮২০টি file এবং চারটি manifest পরীক্ষা করেছি। Study route, stylesheet, concept titles ও synthetic fixture-সহ ১১টি marker-এর match ছিল ০। Study source-এ expected marker পাওয়া গেছে, তাই scanner-এর positive control-ও পাস। একই build থেকে study URL HTTP ৪০৪ দিয়েছে। [Production bundle scan](../.data/student-v4-phase4-closeout/bundle-verification.json)

### ৬ · Mobile ও accessibility

Chromium-এ negative answer, sign toggle ও zero entry দিয়ে saved values যাচাই হয়েছে। Enter ও question chip সঠিক field-এ focus দিয়েছে। Simulated keyboard viewport-এ active field দৃশ্যমান ছিল। **Go to submit** button submit control-এ focus দিয়েছে এবং submit control-এর height অন্তত ৪৪ px ছিল। Timer-এর জন্য একটি urgency live status পাওয়া গেছে এবং deadline submission-এর পর Results খুলেছে। Physical Android/iOS, native mobile keyboard ও screen reader **NOT VERIFIED**। [Keyboard ও timer evidence](../.data/student-v4-phase4-closeout/browser-verification.json) · [Device inventory](../.data/student-v4-phase4-closeout/device-availability.json)

### ৭ · Git, handover ও approval

- Branch `main`, HEAD `c984115c38d5556fb75da4c6f4085722b48a4c5d`। Staged ০। Unstaged tracked পরিবর্তন ৯টি, আগের ১টি removal এবং ১২টি untracked file আছে। [Closeout Git inventory](../.data/student-v4-phase4-closeout/git-inventory.txt)
- Closeout-এর source changes `app/student/practice/[sessionId]/page.tsx`, `components/student/practice-result.tsx`, `components/student/level-up-celebration.tsx` ও `lib/practice-result-messaging.ts`-এ। `lib/practice-result-messaging.test.ts`-এ regression expectations আপডেট হয়েছে। আগের Phase 04 working tree-তে `components/student/practice-retry-prompt.tsx` অপসারিত ছিল। Closeout-এ নতুন source removal হয়নি।
- Phase 03 visual approval-এর প্রশ্নে stakeholder বলেছিলেন “hm start phase 4”। Phase 04 implementation report reviewed। Phase 04-এর visual approval **বাকি**। [Handover](SWIFTMATH_HANDOVER.md) · [Progress](SWIFTMATH_PROGRESS.md)
- Original Phase 04 preflight evidence-এর ২১টি file-এর SHA-256 যাচাই হয়েছে। Closeout artifacts আলাদা local `.data` directory-তে আছে। Local Linux build/Sharp tracing ও production deployment এই যাচাইয়ের বাইরে। [Original preflight](../.data/student-v4-phase4/index.html) · [Preflight fingerprints](../.data/student-v4-phase4-closeout/preserved-preflight-sha256.json)
