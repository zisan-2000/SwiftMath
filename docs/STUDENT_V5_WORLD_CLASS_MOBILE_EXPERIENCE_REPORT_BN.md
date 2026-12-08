# SwiftMath V5 Student Portal

## সারাংশ

Mathematics Atelier V4-এর ওপর Student Portal-এর মোবাইল অভিজ্ঞতা আপডেট করা হয়েছে। Student app bar, প্রধান navigation, Dashboard-এর learning priority, Practice Center, assessment layout, Homework, Rankings এবং Settings-এ পরিবর্তন আছে। নতুন layout ও browser সুবিধাগুলো বিদ্যমান role, institute এবং feature availability অনুসরণ করে।

কাজের baseline `main` শাখার `ae47b40`। Phase 06 এবং 07-এর local reports এই কাজের ভিত্তি। V5 review-এর জন্য নতুন evidence রাখা হয়েছে। Phase 06 বা 07-এর stakeholder approval এই রিপোর্ট থেকে অনুমান করা হয়নি।

## প্রাথমিক অডিট

- **Navigation** · V4-এ keyboard-aware dock, active route, feature flag এবং focused assessment shell ছিল। ৩৯০ px-এ header-এ theme, notifications ও account actions ছিল এবং secondary navigation একাধিক জায়গায় ছড়িয়ে ছিল।
- **Dashboard ও Practice** · Dashboard-এর exam/resume/practice priority যথাযথ ছিল। Greeting, academic context এবং CTA আরও কাছে আনার জায়গা ছিল। Standard Practice worksheet-এর সব question একসঙ্গে দেখা যেত। একটি প্রশ্নে মনোযোগ দেওয়ার layout ছিল না।
- **Results ও Flash** · persisted result, answer review, Flash phase colors ও timing-sensitive playback-এর দায়িত্ব আলাদা ছিল। UI-এর কাজের জন্য submission, answer delivery বা playback engine বদলানোর প্রয়োজন ছিল না।
- **Homework** · First/Final upload, preview, native capture fallback, server timing ও private photo access ছিল। Baseline-এ ৩৯০ px-এ featured assignment-এর file picker-এর top ছিল ৯২০ px।
- **Rankings** · Institute ও Global ranking-এর গণনা, qualification, tie-break, filter এবং responsive rows আগে থেকেই চালু ছিল। ৩৯০ px Institute fixture-এ প্রথম row শুরু হয় ৮৫৭ px-এ।
- **Notifications ও Account** · Baseline axe check-এ Student account trigger-এর দৃশ্যমান initials এবং sound switch-এর দৃশ্যমান state-এর সঙ্গে accessible name-এর অমিল পাওয়া যায়। Notification filters-এ একাধিক pill row ছিল। Student account একই staff card layout ব্যবহার করত।

## Design decisions

- শেখার পরবর্তী কাজ ও real progress সামনে রাখার জন্য V4 Dashboard-এর server data ও action priority ব্যবহার করা হয়েছে। এখানে Duolingo-এর lesson path, Brilliant-এর practice-first presentation ও Khan Academy-এর mastery evidence প্রাসঙ্গিক। [Duolingo home design](https://blog.duolingo.com/new-duolingo-home-screen-design/) · [Brilliant learning approach](https://brilliant.org/faq/) · [Khan Academy mastery](https://support.khanacademy.org/hc/en-us/articles/115002552631-What-are-Course-and-Unit-Mastery)
- Compact screen-এ হাতের কাছে navigation এবং secondary screen-এ parent route রাখা হয়েছে। App bar institute identity ধরে রাখে। V4-এর responsive sidebar desktop-এ থাকে। [Apple HIG layout](https://developer.apple.com/design/human-interface-guidelines/layout) · [Android adaptive navigation](https://developer.android.com/develop/ui/compose/layouts/adaptive/build-adaptive-navigation)
- V4-এর semantic surfaces, theme, number typography ও institute brand থেকে রং নেওয়া হয়েছে। V5 CSS spacing, touch height, focus treatment ও reusable segmented controls যোগ করে। Homework এবং timed playback-এ decoration কম রেখে UI-এর hierarchy কাজ অনুযায়ী সাজানো হয়েছে। [Headspace brand illustration](https://live.standards.site/headspace/illustration) · [Linear design reset](https://linear.app/now/a-design-reset)

## Route অনুযায়ী বাস্তবায়ন

- **`/student`** · Mobile app bar-এ page context ও institute identity আছে। Greeting-এর কাছেই Academic Level, Practice Sub-level ও Group দেখা যায়। বিদ্যমান next action ও urgent Homework একই learning order অনুসরণ করে। Install action page heading থেকে সরিয়ে Dashboard-এর শেষে রাখা হয়েছে এবং Account ও install guide থেকেও পাওয়া যায়।
- **`/student/practice`** · Standard mode-এর প্রশ্নসংখ্যা, কার্যকর সময়সীমা এবং pass target Start action-এর আগে দেখা যায়। Resume condition ও Challenge/Review-এর নিয়ম আগের data model অনুসরণ করে।
- **`/student/practice/[sessionId]`** · একাধিক প্রশ্নের Standard Practice-এ Worksheet এবং Focus mode আছে। Worksheet default। একই answer state ও draft key ব্যবহার হয়। Focus mode-এ previous/next এবং question jump আছে। Enter পরের answer field-এ যায়। Scheduled Exam, Challenge ও Review তাদের worksheet navigation ব্যবহার করে। Native numeric input এবং ± দিয়ে negative ও zero দেওয়া যায়।
- **Practice ও Scheduled Exam results** · Persisted verdict ও score থেকে result তৈরি হয়। Answer review-এর anchor keyboard focus নিতে পারে। Correct, Incorrect ও Unanswered filters বিদ্যমান authorized terminal payload ব্যবহার করে।
- **`/student/flash-anzan` ও `/student/flash-anzan/[attemptId]`** · Mobile preparation, playback controls ও Result action-এর touch area বাড়ানো হয়েছে। Signed-number rendering, countdown, answer locks, release boundary এবং scoring বিদ্যমান engine থেকে আসে।
- **`/student/homework`** · Current, Schedule ও History jump links আছে। Due time, current step ও upload actions সামনে। Opens, time limit ও maximum score একই assignment-এর details disclosure-এ আছে। ক্যামেরা ও file picker, reusable preview, transfer progress এবং server timing আগের upload flow ব্যবহার করে।
- **`/student/ranking` এবং `/student/ranking/global`** · Compact personal context, nested Ranking dock state এবং Global থেকে Institute back link আছে। Qualification summary দৃশ্যমান। বিস্তারিত rules প্রয়োজনে খোলা যায়। Ranking calculation ও visible fields বিদ্যমান implementation থেকে আসে।
- **`/student/notifications`** · All/Unread navigation এবং একটি compact type menu আছে। Filter বদলালে page 1 থেকে results দেখায়। Dhaka date দিয়ে Today ও Earlier group করা হয়। Mark all, unread counts, pagination এবং authorized action links পুনর্ব্যবহৃত।
- **`/account`** · Student-এর Profile, Security, Appearance, Notifications ও Mobile app settings ছোট section ও disclosure-এ সাজানো হয়েছে। Light, Dark ও System theme আছে। Existing password form, push setup anchor, notification preferences, chime এবং sign-out ব্যবহার হয়। Staff একই route-এর staff layout ব্যবহার করেন।
- **`/student/help/install`** · Mobile layout সংক্ষিপ্ত। Native install event, installed indicator এবং device-specific guide বিদ্যমান install provider ব্যবহার করে।
- **Shared states** · Student segment-এর retry ও Home action আছে। App shell browser-এর offline event দেখায়। Offline বার্তাটি data availability-এর প্রতিশ্রুতি দেয় না। Active Player তাদের existing saved-result, retry ও recovery state ব্যবহার করে।

## Business rules ও release-এর সীমা

পরিবর্তন Student UI ও shared component-এর Student branch-এ। Schema migration দরকার নেই। Assessment server actions, protected answer selection, deadline, progression, Flash acknowledgement, Homework upload transport, private photo API, scoring বা rankings-এর query পরিবর্তিত হয়নি। Service worker ও private route caching policy একই কোড ব্যবহার করে।

বাস্তব Android Chrome, iOS Safari, OS keyboard, VoiceOver/TalkBack, native install consent, Push delivery ও Linux x64 Sharp runtime-এর verification release QA-তে প্রয়োজন। Native numeric keyboard রেখে Standard Practice-এর Focus mode বেছে নেওয়া হয়েছে। Custom mathematical keypad-এর সঙ্গে বাস্তব-device usability comparison এই run-এ করা হয়নি। Installed PWA emulation-কে physical device test হিসেবে গণনা করা হবে না।

V4 Phase 10-এর unexplained blank-answer incident, Linux runtime, configured skips ও safe rollout follow-up-এর ক্ষেত্রে আগের evidence এবং checklist প্রযোজ্য। V5 কোনো নতুন progression বা assessment policy প্রবর্তন করে না। [V4 final release checklist](STUDENT_V4_PHASE_10_FINAL_RELEASE_CHECKLIST_BN.md)

## Evidence

Authenticated baseline `next start` দিয়ে ৩৯০ ও ১৪৪০ px, Light ও Dark-এ নেওয়া হয়েছে। Local fixture ও test database production থেকে পৃথক। [Before/after gallery](../.data/student-v5/index.html) · [Baseline matrix, axe ও local navigation timings](../.data/student-v5/before.json) · [Git baseline](../.data/student-v5/git-before.txt)

### Responsive ও accessibility verification

- **Baseline** · ১২টি screen ও ৪৮টি viewport/theme combination। **V5** · ১২টি screen ও ৩০০টি viewport/theme/orientation combination। ৩২০, ৩৬০, ৩৭৫, ৩৯০, ৩৯৩, ৪১২, ৪৩০, ৭৬৮, ১০২৪, ১২৮০, ১৪৪০ ও ১৯২০ px-এ Light/Dark, সঙ্গে ৮৪৪×৩৯০ landscape। কোনো document-level overflow বা browser JavaScript exception পাওয়া যায়নি। প্রতিটি screen-এর ৩৯০ ও ১৪৪০ px Light/Dark screenshots আছে। [Matrix ও evidence](../.data/student-v5/after.json)
- ৩৯০ px-এ axe WCAG A/AA-এর ২৪টি V5 scan-এ ০ violation। Baseline-এ ২৪ scan-এর মধ্যে ২০টিতে accessible name mismatch ছিল। Alert sound disclosure খোলার পর targeted label check-ও পাস। ২০০% root text size ও simulated দীর্ঘ বাংলা/ইংরেজি names-এর ৬৪০ px case-এ document width ৬৪০ px। এটি browser zoom বা physical screen-reader certification নয়। [Extended browser evidence](../.data/student-v5/extended-browser.json)

### Before ও After পরিমাপ

Rubric-এর responsive **১৫** ও automated accessibility **১০** পয়েন্টের evidence যাচাই করা হয়েছে। সব sampled width-তে document overflow শূন্য হলে ১৫, এবং দুই theme-এ axe violation শূন্য হলে অতিরিক্ত ১০ evidence point। এই সংকীর্ণ নিয়ম complete usability score দেয় না। Baseline-এর viewport coverage কম ছিল। Interaction, visual craft, learning effectiveness এবং field performance-এর অযাচাইকৃত অংশ থেকে কোনো পয়েন্ট যোগ হয়নি। [Per-screen computations](../.data/student-v5/comparison.json)

- **২৫ → ২৫ evidence point** · Practice Player ও Flash Result।
- **১৫ → ২৫ evidence point** · Dashboard, Practice Center, Practice Result, Flash Center, Homework, Institute Ranking, Global Ranking, Notifications, Install guide এবং Account।
- ৩৯০ px-এ Practice Start-এর top **৩৩২ → ৩২৪ px**, Flash preparation **৫৪১ → ৫১৮ px**, Homework file picker **৯২০ → ৮৬৭ px** এবং প্রথম Institute ranking row **৮৫৭ → ৬৬৫ px**। Homework file picker-এর জন্য ছোট scroll এখনও লাগে। Dashboard-এর Resume **৩১৮ → ৪০৩ px** হয়েছে, কারণ Action-এর আগে Academic ও Practice context দেখানো হয়েছে। Due-soon Homework এবং Resume দুটোই ৩৯০×৮৪৪ fixture-এর প্রথম screen-এ দেখা যায়।
- ১২টি localhost navigation-এর median TTFB **২৪৯ → ১০০ ms**, FCP **৫৮৬ → ৪৩২ ms** এবং LCP **৫৮৬ → ৪৩২ ms**। এগুলো single-run lab measurements। Production latency, field Core Web Vitals, p75 অথবা বাস্তব device performance-এর প্রমাণ হিসেবে ব্যবহার করা যাবে না। [Baseline timings](../.data/student-v5/before.json) · [V5 timings](../.data/student-v5/after.json) · [Core Web Vitals measurement](https://web.dev/articles/vitals)

### Build ও database evidence

- **PASS** · Windows x64 production build এবং build-এর TypeScript validation। Main matrix build `FuEV3VhnLqCeYpQ48A4qE`। Focus mode-এর mobile grid alignment সংশোধনের পর closeout build `Dv4Cy_REuXpoEE6FhvIuy` এবং targeted authenticated retest পাস। Next.js shadow build-এ multiple workspace lockfile এবং stale Browserslist database warning ছিল। Windows-এ Linux Sharp trace পরীক্ষা skip হয়। Local runtime-এ GLib/Vips interpretation warning দেখা গেছে। Captured Student screen requests ২০০ হয়েছে। Linux Sharp verification release checklist-এ আছে। [Matrix build](../.data/student-v5/release-build.log) · [Closeout build](../.data/student-v5/closeout-build.log) · [Runtime log](../.data/student-v5/release-server.log)
- **PASS** · Closeout production client/server-এর ১,৩৬৩টি output file-এ ৮টি synthetic fixture/development marker-এর match ০। [Bundle isolation](../.data/student-v5/closeout-bundle-isolation.json)
- **PASS** · পৃথক PostgreSQL targets-এ Flash Anzan ৪৭/৪৭, Homework ৩১/৩১ ও Practice ৩/৩। Dedicated synthetic source database fingerprint test-এর আগে ও পরে মিলে গেছে। প্রথম Flash database pass-এর সঙ্গে অন্য fixture insert চলায় source fingerprint বদলেছিল। আলাদা source দিয়ে পুনঃপরীক্ষায় gate পাস করে। [Final Flash](../.data/student-v5/flash-db-final.log) · [Homework](../.data/student-v5/homework-db.log) · [Practice](../.data/student-v5/practice-db.log) · [Initial Flash run](../.data/student-v5/flash-db.log)
- **PASS** · Full Vitest ৬০৯ পাস, ০ fail, ১৩০ configured skip। Standard Focus mode-এ restored negative/zero answers এবং Exam-এ worksheet-only navigation-এর দুটি regression test যোগ হয়েছে। প্রথম concurrent run-এ Recharts test timeout ও চারটি worker initialization timeout হয়েছিল। এক worker দিয়ে সম্পূর্ণ পুনঃপরীক্ষা পাস করে। [Final Vitest](../.data/student-v5/vitest-final.log) · [Initial run](../.data/student-v5/vitest.log)
- **PASS** · ESLint ০ error, আগের ৬ warning। [Lint](../.data/student-v5/lint.log)
- **PASS** · ১২/১২ authenticated assessment browser regression। Scheduled Exam-এর concurrent Start/submit, slow submit, lost response, recovered result, manual retry এবং timeout-এর দুই outcome পাস। Standard, Challenge ও Review-এর saved result এবং signed Flash playback-এর ২/২ correct persisted result দেখা গেছে। [Assessment results](../.data/student-v5/assessment-regression/browser-results.json)
- **PASS** · Flash Anzan HTTP ৬২/৬২ পুনঃপরীক্ষায় পাস। প্রথম concurrent run দ্বিতীয় question-এর playback token check-এ থেমেছিল। একই implementation-এর পুনঃপরীক্ষায় token, answer lock, saved result, permission এবং feature-disabled checks পাস হয়। Timing-sensitive প্রথম run-এর evidence সংরক্ষিত আছে। [Final HTTP run](../.data/student-v5/flash-http-retest.log) · [Initial HTTP run](../.data/student-v5/flash-http.log)
- **PASS** · ১০টি V5 interaction case প্রথম run ও targeted পুনঃপরীক্ষা মিলিয়ে পাস। Initial run-এ Notification Mark all-এর ১০ s wait শেষ হয়েছিল, যদিও DB update হয়েছিল। Action response ও empty state দুইটি অপেক্ষা করে পুনঃপরীক্ষা পাস। Foreign result request stream-এ ২০০ হলে denial HTML ও private fields-এর অনুপস্থিতি যাচাই করে পাস। Staff CardTitle existing text element দিয়ে যাচাই করা হয়েছে। Repeated login-এ ৪২৯ পাওয়ার পর fresh local preview-তে Teacher ও Admin settings পাস। [Initial interaction run](../.data/student-v5/interaction-initial-results.json) · [Targeted retest](../.data/student-v5/browser-interactions-retest.log) · [Closeout interactions](../.data/student-v5/interaction-closeout-results.json)
- Closeout Focus mode-এ touch-driven Previous/Next, এক কলামের layout, session refresh-এর পর draft এবং PostgreSQL-এ `-3`, `0`, `NULL` answer যাচাই হয়েছে। [Focus screenshot](../.data/student-v5/screens/after-standard-focus-390-final.png)

## Source changes

- **Student shell** · `app/student/layout.tsx`, `app/student/error.tsx`, `components/student/v4/student-header.tsx`, `components/student/v5/student-mobile.css`, `components/student/v5/student-connection-status.tsx`।
- **Dashboard ও Practice** · `app/student/page.tsx`, `components/dashboard/student-dashboard.tsx`, `components/student/practice-center.tsx`, `components/student/practice-center.css`, `components/student/practice-runner.tsx`, `components/student/practice-answer-review.tsx`, `components/student/practice-runner.test.ts`।
- **Homework ও Rankings** · `app/student/homework/page.tsx`, `components/student/student-standings.tsx`।
- **Settings ও Notifications** · `app/account/layout.tsx`, `app/account/page.tsx`, `components/account/account-page-shell.tsx`, `components/account/notification-sound-panel.tsx`, `components/nav/user-menu.tsx`, `components/notifications/notification-inbox-filters.tsx`, `components/notifications/notification-list.tsx`, `components/student/v5/student-account-controls.tsx`।
- **Handover** · `docs/SWIFTMATH_HANDOVER.md` ও `docs/SWIFTMATH_PROGRESS.md`।

## Release readiness

**স্থানীয় visual UAT-এর জন্য প্রস্তুত।** Windows closeout preview `http://127.0.0.1:3564/student` synthetic data ব্যবহার করে। Local gallery একই ধরনের fixture দিয়ে before/after তুলনা দেয়।

**Outstanding** · ৯৫+/১০০ overall score, production p75 performance, physical Android/iOS ও real screen reader, HTTPS/Linux runtime, real install/push এবং camera capture। Browser automation-এ নির্বাচিত empty, key input, filter, permission, offline ও retry flow দেখা হয়েছে। প্রতিটি route-এর প্রতিটি failure injection এবং hardware-specific state পূর্ণভাবে চালানো হয়নি। Super Admin `/account` আলাদা authenticated browser run-এ দেখা হয়নি। Release-এর আগে device UAT ও V4 release checklist সম্পন্ন করে stakeholder review নেওয়া প্রয়োজন।

## Student Dashboard পুনঃঅডিট ও mobile-first refinement

৭ ডিসেম্বর ২০২৬। আগের V5 build-এ Home-এর content heading app bar-এর শিরোনাম পুনরাবৃত্তি করত। Flash shortcut ও আলাদা level blocks একসঙ্গে mobile Resume action-কে ৩৯০ px viewport-এ ৪০৩ px নিচে ঠেলে দিত।

- নতুন Home-এ personalized heading ও এক লাইনের Academic Level এবং Group context-এর পরেই প্রধান action। বর্তমান practice sub-level Practice card ও Learning Path-এ দেখা যায়। Scheduled Exam-এর জন্য পৃথক amber treatment, Practice-এর জন্য institute-branded panel, এবং unassigned বা locked state-এর জন্য neutral panel আছে।
- Homework-এর due status এবং সময় পরের card-এ আছে। Mobile-এ প্রধান action পূর্ণ প্রস্থের এবং অন্তত ৪৮ px উঁচু। প্রশস্ত screen-এ Homework ও প্রধান action পাশাপাশি থাকে। Flash Anzan বিদ্যমান dock, drawer ও sidebar থেকে পাওয়া যায়।
- Weekly performance, practice activity, Learning Path, class marks ও achievements রাখা হয়েছে। Existing data, priority, exam actions, permissions ও ranking logic ব্যবহার করা হয়েছে।
- একই synthetic account, ৩৯০ px Light viewport-এ **Resume ৪০৩ → ২৬৭ px**, প্রথম **Homework row ৫৩৫ → ৪০১ px**, বাটন **৪৬ → ৪৮ px**। ৩২০–১৯২০ px-এর আটটি প্রস্থে Light/Dark মিলে ১৬টি case ও একটি landscape check-এ document overflow শূন্য।
- Authenticated Chrome-এ Resume practice, Homework disclosure, class history, unassigned state এবং Scheduled Exam Start থেকে Player যাচাই হয়েছে। Light/Dark axe scan-এ ০ violation। ২৭টি focused test, TypeScript, changed-file ESLint ও Windows production build পাস। Physical-device ও Linux runtime যাচাই আগের release checklist অনুযায়ী বাকি।
- পরিবর্তিত UI files `app/student/page.tsx`, `components/app-shell.tsx`, `components/dashboard/student-dashboard.tsx`, `components/dashboard/student-dashboard.css` ও `components/student/v5/student-mobile.css`। [Before/after gallery](../.data/student-home-mobile/index.html) · [Baseline](../.data/student-home-mobile/before.json) · [Browser evidence](../.data/student-home-mobile/after.json) · [Build](../.data/student-home-mobile/build.log)
