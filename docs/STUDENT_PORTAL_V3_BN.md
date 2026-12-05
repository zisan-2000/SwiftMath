# SwiftMath Student Portal V3

Scope: Student layout ও নিচের দশটি route। InstituteTheme, role/permission checks, notification sync, existing actions, timers এবং data loaders এই কাজের ভিত্তি। Browser evidence-এর জন্য loopback-only PostgreSQL-এ synthetic fixtures এবং local Chrome ব্যবহার করা হচ্ছে।

## Phase Zero

1. `/student` — আসল practice analytics, streak, badges, class marks এবং exam/resume action আছে। Greeting, next action, progress এবং KPI একই visual weight পায়। নতুন layout-এ next action আগে, তারপর learning path ও activity।
2. `/student/practice` — effective group timer, prerequisites, three modes, lock/retry এবং recent history আছে। তিনটি প্রায় অভিন্ন mode card এবং আলাদা metric cards-এর বদলে একটি main practice area ও দুটি ছোট mode entry।
3. `/student/practice/[sessionId]` — active runner-এ safe question props, countdown, numeric inputs ও submit; ফলাফলে scored review ও retry আছে। সমীকরণ ও inputs-এর focus বাড়বে, result-এ accuracy এবং review আলাদা হবে।
4. `/student/flash-anzan` — feature flag, permissions, assigned activity, windows, attempt limits ও history আছে। ISO timestamps এবং flat list scan করা কঠিন। Number rail, local times ও grouped activity history।
5. `/student/flash-anzan/[attemptId]` — server-clock playback, signed input, locked answers, sound, fullscreen, interruption/result আছে। সাধারণ nav থেকে dedicated focus layout ও phase-first presentation।
6. `/student/homework` — snapshots, history filters, first/final uploads ও recovery আছে। Filter form সবসময় প্রথমে আসে এবং raw status codes পড়ে বোঝা কঠিন। Deadline-led sections, readable status ও feedback।
7. `/student/ranking` — scope, period, level, strict qualification ও table আছে। Personal position এবং ranked list আলাদা গুরুত্ব পাবে।
8. `/student/ranking/global` — canonical step, step filters এবং privacy-aware cross-institute ranking আছে। Step এবং personal position আলাদা বিশ্বব্যাপী board-এ দৃশ্যমান হবে।
9. `/student/notifications` — inbox filters, pagination, read actions ও sync আছে। Student view-তে duplicate statistic cards সরিয়ে unread count, settings এবং inbox এক workspace-এ।
10. `/student/help/install` — browser detection ও shared install guidance আছে। Device illustration, platform steps, installed state এবং existing install capability।

## Design system

Student layout-এ scoped canvas, ink ও surface tokens। Warm paper, indigo typography, muted mint/amber emphasis এবং branded accents। Logo/name এবং institute primary রঙ existing theme provider থেকে আসে; text/button tones ink ও paper-এর সঙ্গে mix করে contrast রাখা হয়। SVG abacus/geometry শিক্ষার ধরন বোঝাতে ব্যবহার হয়। Native inputs, links, disclosures, lists ও buttons keyboard semantics ধরে রাখে। Mobile bottom dock চারটি প্রধান route দেখায়, existing drawer/head controls বাকি destinations ধরে রাখে। Focus sessions আলাদা chrome ব্যবহার করে। Reduced motion-এ Student transitions বন্ধ থাকে।

## Verification

Baseline এবং redesigned UI local Chromium-এ authenticated synthetic records দিয়ে চালানো হয়েছে। **প্রতি version-এ ৬০টি route screenshot** আছে, ১০টি route × ৩টি representative width (390, 768, 1440) × light/dark। Full-page captures-এ viewport-এর fixed bottom dock তার আসল অবস্থানেই আছে। অতিরিক্ত capture-এ active Flash number, Practice result, Exam timer এবং Homework timer আছে। Development-only captures-এ Next dev indicator দেখা যেতে পারে।

- [Before screenshots](../.data/student-portal-v3/before/)
- [Before/after screenshot gallery](../.data/student-portal-v3/index.html)
- [Final redesign screenshots](../.data/student-portal-v3/final/) ও [অতিরিক্ত interaction captures](../.data/student-portal-v3/refined/)
- [Desktop visual comparison, before](../.data/student-portal-v3/before-contact-light-1440.png) ও [after](../.data/student-portal-v3/refined-contact-light-1440.png)
- [Tablet visual comparison, before](../.data/student-portal-v3/before-contact-light-768.png) ও [after](../.data/student-portal-v3/refined-contact-light-768.png)
- [Mobile dark visual comparison, before](../.data/student-portal-v3/before-contact-dark-390.png) ও [after](../.data/student-portal-v3/refined-contact-dark-390.png)
- [Viewport ও accessibility results](../.data/student-portal-v3/final.json)
- [Additional institute brand palette checks](../.data/student-portal-v3/brand-stress.json)
- [Functional browser results](../.data/student-portal-v3/browser-flows-verified.json)
- [Homework active-state render regression](../.data/student-portal-v3/homework-render-key.json)
- [Production-mode browser smoke](../.data/student-portal-v3/production-smoke.json)

320, 375, 390, 430, 768, 1024, 1280 ও 1920px-এ প্রতিটি route-এর document width পরীক্ষা হয়েছে। Final pass-এ ১৬০টি width/theme combination-এ page overflow নেই। 390px-এ light/dark মিলিয়ে ২০টি axe scan-এ automated violation নেই। Dashboard-এর transient Recharts width overflow server-rendered activity chart দিয়ে সরেছে। Existing status colors ও inline link contrast আলাদা করে refine করা হয়েছে। সাদা, lime এবং গাঢ় violet primary দিয়ে Dashboard-এ অতিরিক্ত ৬টি light/dark axe scan-এ violation পাওয়া যায়নি।

### Page-wise design review

নিচেরগুলো screenshot ও local browser-এর ভিত্তিতে **নিজস্ব design review score**। ক্রম হলো Craftsmanship (15), Originality (15), Typography (10), Hierarchy (10), Illustration (10), Components (10), Responsive (10), Accessibility (10), Motion (5), Efficiency (5)। এগুলো independent certification বা production acceptance নয়। Automated accessibility clean হলেও real assistive-technology ও device verification বাকি, তাই পূর্ণ accessibility marks দেওয়া হয়নি।

1. **Dashboard — 97/100** (14/15/10/10/10/10/10/9/4/5)। Resume বা exam action greeting-এর আগের সমতলের status block থেকে primary task-এ এসেছে। Abacus composition, real milestones, actual activity এবং nearest open unstarted homework আলাদা sections-এ। Homework summary শুধু ইতিমধ্যে materialized open assignments পড়ে।
2. **Practice Center — 95/100** (14/14/10/10/9/10/10/9/4/5)। Standard-এর বড় area, Challenge/Review-এর concise rows ও current level facts রাখা হয়েছে। তিনটি mode-এর আসল actions test হয়েছে।
3. **Practice & Exam — 95/100, visual only** (14/14/10/10/10/10/10/8/4/5)। Focus shell-এ distraction কম, বড় mathematical expressions, answered count, সময় ও answer fields পরিষ্কার। Exam start-এর inherited redirect issue থাকায় full functional quality gate পূর্ণ হয়নি।
4. **Flash Center — 96/100** (14/15/10/10/10/9/10/9/4/5)। Number rail exercise-এর ধরন বোঝায়। Availability, attempt usage, Bangladesh-local times এবং expandable attempt history পড়া সহজ। Per-question timing control student center-এ দেখানো হয় না।
5. **Flash Player — 96/100** (14/14/10/10/10/9/10/9/5/5)। Focus chrome ও বড় centered number stages। Live phase, answer locking, saved accuracy ও fullscreen headless Chrome-এ পরীক্ষা হয়েছে।
6. **Homework — 94/100** (14/14/10/10/8/10/10/9/4/5)। Deadline-led sections, filter disclosure, final upload/timer, feedback ও attempt history পরিষ্কার। Native picker device test বাকি এবং design target-এর নিচে রইল।
7. **Institute Ranking — 95/100** (14/14/10/10/9/10/10/9/4/5)। Personal position ও real ranked rows। Mobile-এ position, name ও ফলাফল inline থেকে stacked হয়। Filters-এ scope ও period পরীক্ষা হয়েছে।
8. **Global Ranking — 96/100** (14/15/10/9/10/10/10/9/4/5)। Globe art, step-first navigation এবং পৃথক personal position। Canonical rules readable রাখা হয়েছে। Seeded browser fixture-এ Global board-এর empty state দেখা গেছে।
9. **Notifications — 95/100** (14/14/10/10/9/10/10/9/4/5)। Inbox-এর উপরে unread count, settings ও mark read; সারিতে লেখা দিয়ে unread state। Filtering, pagination route এবং actual read-state update যাচাই হয়েছে।
10. **Install — 96/100** (14/15/10/10/10/9/10/9/4/5)। Device illustration, device-specific ordered steps, native-install capability এবং installed-state confirmation। Android/iOS user agent ও standalone indication browser emulation-এ যাচাই হয়েছে।

### Functional and build evidence

- Local browser-এ **১১টি workflow PASS**: mobile dock, keyboard skip link, drawer destinations, practice mode starts, signed numeric answer, score details, exam resume/timer/submit, Flash live playback/locking/fullscreen, homework filters, slow upload ও intentionally interrupted finalization-এর recovery, private photo, notification read/filter, install guide, unassigned/locked state এবং 320px-এ লম্বা নাম। Exam start redirect-এর একটি pre-existing failure আলাদা করে নিচে উল্লেখ করা হয়েছে।
- Homework-এর timer ও final-photo form-এর React keys আলাদা করা হয়েছে। Active attempt reload করার পর timer ও upload control দুটোই দৃশ্যমান এবং duplicate-key warning নেই।
- Teacher/Admin home এবং unauthenticated redirect-এ Student shell বা bottom dock নেই। Global, practice ও homework scopes-এর original server loaders ব্যবহৃত হচ্ছে।
- Scheduled exam-এর Start CTA existing server action-এই submit করে। Browser-এ session তৈরি হলেও প্রথম response-এ dashboard-এ ফেরত এসেছে। [app/student/actions.ts](../app/student/actions.ts)-এ success `redirect()` একই `try/catch`-এর মধ্যে আছে; catch redirect signal-টিও ধরে। Source baseline-এ একই ছিল। Resume exam থেকে timer ও submission সফল। UI-only scope অনুযায়ী action পরিবর্তন করা হয়নি।
- TypeScript, পরিবর্তিত TypeScript files-এর ESLint ও production build সফল। Default Vitest suite **561 passed, 119 opt-in skipped**। প্রথম parallel run-এ dashboard mock-এর নতুন query support যোগ করতে হয়েছে এবং overloaded workers timeout দিয়েছিল। দুই worker দিয়ে পূর্ণ rerun সফল।
- Dedicated local PostgreSQL regression-এ **Homework uploads 31/31**, **Flash Anzan 39/39**। ঐ integration suites source lab database fingerprint অপরিবর্তিত ছিল।
- Student chart এখন server-rendered। Illustration SVG, কোনো নতুন runtime library নেই, এবং CSS/illustration source প্রায় 6.2 KiB gzip একত্রে। এটি asset-size inspection, device latency benchmark নয়। Windows build-এ Linux Sharp trace check skip হয়েছে।

### File inventory

- Student routes/layout: `app/student/{layout,loading,page}.tsx`, `practice/page.tsx`, `practice/[sessionId]/page.tsx`, `homework/{page,error}.tsx`, `ranking/page.tsx`, `ranking/global/page.tsx`, `help/install/page.tsx`। Flash ও Notifications route entry একই; তাদের render branches পরিবর্তিত।
- Existing components: `components/app-shell.tsx`; `components/student/{student-page-shell,practice-focus-shell,practice-runner,ranking-tabs}.tsx`; `components/dashboard/{student-dashboard,learning-journey}.tsx`; `components/flash-anzan/{flash-pages,flash-student-player}.tsx`; `components/notifications/{notifications-inbox-shell,notification-list,notification-row}.tsx`; `components/pwa/{install-guide-page,install-guide-content}.tsx`।
- New Student UI: `components/student/student-portal.css`, `student-bottom-nav.tsx`, `student-illustrations.tsx`, `student-standings.tsx`। Access regression assertion: `app/student/dashboard-actions.test.ts`।

### Remaining verification

বাস্তব Android/iOS camera picker, browser install prompt, installed PWA lifecycle, physical tablet, VoiceOver/TalkBack এবং production network performance এই loopback lab থেকে যাচাই হয়নি। Local upload dev storage ও synthetic ছবি দিয়ে পরীক্ষা হয়েছে। Vercel Blob বা production records ব্যবহার হয়নি। Screenshots ও scores scoped browser evidence, আর এই redesign deploy করা হয়নি।
