# SwiftMath V4 · Phase 07 Rankings

## Scope ও checkpoint

Owner-এর Phase 07 Master Prompt-এ “Start Phase 07 and preview” authorization পাওয়া গেছে। Phase 06-এর visual approval-এর আলাদা রেকর্ড পাওয়া যায়নি। শুরুতে branch `main`, HEAD `5ccbc068bb2e57cd9152cf13d2519165854f0b3c`। Staged, unstaged ও untracked তিনটিই খালি ছিল। [Initial Git inventory](../.data/student-v4-phase7/git-before.txt)

## Existing rules ও data mapping

- **Institute।** Student session-এর institute থেকে active students। `scope=group` signed-in student-এর নিজের group ব্যবহার করে। `level` নিজের institute-এর active level থেকে validate হয়। URL দিয়ে arbitrary group বা institute নির্বাচন করা যায় না। [Institute route](../app/student/ranking/page.tsx) · [Service](../server/ranking.ts)
- **Global।** Active students ও active institutes। ঠিক একটি canonical starter step। Level-এর operation, terms, range, question count, time limit ও pass accuracy সব platform default-এর সঙ্গে মিলতে হয়। Bank-sourced বা mixed session বাদ পড়ে। Invalid বা missing step default canonical URL-এ যায়। Existing global board-এর অনুমোদিত display name ও institute name আছে। [Global route](../app/student/ranking/global/page.tsx) · [Canonical rules](../lib/global-ranking.ts)
- **Qualification।** Server-stored Standard Practice-এর scope-এ অন্তত একটি passed ১০০% result এবং duration দরকার। Relevant strict window-এ ১০০%-এর কম accuracy হলে rank থাকে না। ৭/৩০ দিনের filter stats ও strict window দুটোতেই যায়। All time stats-এ ১০০% strict check গত ৭ দিনের। Dates বিদ্যমান server calendar logic থেকে আসে। [Ranking rules](../lib/ranking.ts)
- **Ordering ও ties।** Fastest qualifying pass milliseconds ascending, passes descending, rounded average accuracy descending, তারপর name ascending। Server sequential positions দেয়। একই best time দেখা গেলেও official position আলাদা হতে পারে। Display আগের formatter-এর মতো whole seconds। Browser নতুন rank গণনা করে না।
- **Personal position।** সম্পূর্ণ authorized server board-এর নিজের row থেকে rank ও denominator। Server board-এ row অনুপস্থিত থাকলে “Not ranked in this view” দেখায়। Service ব্যক্তিগত অযোগ্যতার কারণ ফেরত দেয় না, তাই UI first-time ও sub-perfect case-এ আলাদা কারণ দাবি করে না। Dedicated ranking flag নেই। Auth বা role denial existing session redirect ব্যবহার করে।
- **Pagination।** পুরোনো UI-তে সব qualifying rows এক page-এ ছিল। নতুন presentation প্রতি request-এ সর্বোচ্চ ২০টি output rows পাঠায়। Full authorized board server-এ গণনা হয়, ফলে totals, ties এবং অন্য page-এ থাকা নিজের position সঠিক থাকে। Invalid page default হয় এবং too-large page শেষ page-এ নামে। Period, level, step এবং scope link-এ থাকে। [Page projection](../lib/student-ranking-view.ts)

## Baseline, studies ও implementation

Baseline authenticated chromium-এ Institute ও Global-এর desktop, tablet এবং mobile light/dark capture করেছি। একই data থেকে filter-empty ও unranked states-ও আছে। Institute-এর ৩৯০ px view-এ প্রথম row প্রায় ৯০৯ px থেকে শুরু, এবং পুরো ৩০ row একসঙ্গে ছিল। Global step tabs horizontal scroll করত। [Baseline evidence](../.data/student-v4-phase7/baseline.json)

- **A · Mathematics Hall of Excellence।** Editorial personal standing ও abacus-bead motif level context-এর সঙ্গে যায়। A-এর split থেকে desktop personal এবং qualification summary নেওয়া হয়েছে।
- **B · Learning League।** Highlighted personal position ও restrained `You` row mobile-এ অবস্থান বুঝতে সাহায্য করে। একই result দুইবার না দেখাতে আলাদা podium বাদ দিয়েছি।
- **C · Precision Ranking Studio।** Metric alignment ও compact filters scan করা সহজ। Final standings-এর desktop columns এবং mobile-এ labelled metrics এ থেকেই এসেছে।

Institute panel-এ tenant context, Global-এ নির্বাচিত step এবং authorized institute identity দেখা যায়। দুই route-এ shareable filters, personal row shortcut, compact qualification disclosure, accessible table headings, mobile row layout, loading message এবং recoverable error আছে। Global-এর row-তে অন্য institute-এর current local level আর দেখানো হয় না। Student display names, authorized institute labels ও ranking metrics রাখা হয়েছে। Other students-এর email, phone, account identifier বা raw practice payload পাঠানো হয় না। [Rendered gallery](../.data/student-v4-phase7/index.html)

## Test evidence

- Phase 06 baseline ৬০৫ pass ও ১৩০ configured skip। বর্তমান Vitest ৬০৭ pass, ০ fail, ১৩০ skip। দুইটি pagination unit case যোগ হয়েছে। ১২২ থেকে ১৩০-এর বৃদ্ধি Flash DB suite-তে আটটি case যোগ হওয়ার কারণে। Phase 04 HEAD `cae76e1` থেকে Phase 05.3-সহ `81ef6cb` পর্যন্ত integration diff-এ start eligibility, concurrent attempt state, historical requirement, offline finalization, acknowledgement ও fairness boundary/legacy timing-এর নতুন cases আছে। Conditional DB suites `CLASS_PERFORMANCE_TEST_DATABASE_URL` ছাড়া default run-এ skip হয়। [Vitest](../.data/student-v4-phase7/unit-run.log) · [Flash isolated PostgreSQL](../.data/student-v4-phase7/pg-run.log)
- **Ranking integrity।** একই PostgreSQL fixture দিয়ে before/after Institute ৩০টি ও Global ৩১টি row-এর official rank, name ও metric মিলেছে। ৩০ সেকেন্ডের সমান ফল official order রেখেছে। Personal rank যথাক্রমে ৩০ ও ৩১ প্রথম page-এ দৃশ্যমান এবং shortcut নিজের row-তে গেছে। Group/period/level, canonical-step redirect, page state, filtered empty এবং top-ranked ও unranked account যাচাই হয়েছে। [Browser matrix](../.data/student-v4-phase7/browser.json) · [Final-build parity](../.data/student-v4-phase7/browser-Official.json)
- **Ranking privacy।** Guest ও staff ranking content পাননি। Modified tenant/group/foreign level URL-এ Institute board অন্য tenant-এর rows দেয়নি। Global-এ অনুমোদিত cross-institute display name ও institute name এসেছে। HTML/RSC-এ অন্যদের email, contact, internal row ID বা grading field পাওয়া যায়নি। প্রথম harness URL-তে নিজে দেওয়া level ID-এর echo-কে ভুল করে data exposure ধরেছিল। Retest-এ rendered roster, level options ও private field আলাদাভাবে পরীক্ষা করা হয়েছে। [Privacy retest](../.data/student-v4-phase7/browser-tenant.json)
- **Responsive, a11y ও recovery।** দুই route-এ নয় width × দুই theme-এ ৩৬ layout, দুই landscape, ৩২০ px-এ ছয় institute palette × দুই theme × দুই route-এ ২৪ check, দীর্ঘ বাংলা/ইংরেজি নাম এবং চার axe scan হয়েছে। Overflow ও axe violation ০। First-run mobile pagination dock-এর নিচে পড়ছিল। Scoped scroll clearance যোগ করার পর retest পাস। Keyboard traversal ও Apply button dock-এর বাইরে ছিল। Isolated query cancel দিয়ে loading, fallback এবং Reload standings থেকে recovery দেখা হয়েছে। [Layout ও keyboard](../.data/student-v4-phase7/browser.json) · [Final-build layout](../.data/student-v4-phase7/browser-All.json) · [Loading ও recovery](../.data/student-v4-phase7/resilience.json)
- **Production।** TypeScript ও Windows production build `fIMxBdpSno87xvIC6tUqM` পাস। প্রথম `tsc` generated route types refresh হওয়ার আগে চলেছিল। `next typegen`-এর পরে pass। ESLint ০ error ও আগের ৬ warning। ১,৯৪০ production files/manifests-এ ১০টি study/fixture marker-এর match ০, dev route ১৪/১৪ HTTP ৪০৪ এবং Phase 05-এর ৭৬টি evidence hash মিলেছে। Installed worker-এর cache-এ ranked HTML পাওয়া যায়নি। Offline-এ দুই route unavailable ছিল, reconnect ও sign-out-এর পরে দুই request-এ ৩০৭। [Types](../.data/student-v4-phase7/typecheck.log) · [Lint](../.data/student-v4-phase7/lint-run.log) · [Build](../.data/student-v4-phase7/final-build.log) · [Isolation ও PWA](../.data/student-v4-phase7/production-isolation.json)
- **Previous phases।** Exam Results navigation, lost response, draft restore, deadline and concurrent result, Practice, Challenge, Review ও Flash browser regression ১২/১২। Flash HTTP ৬২/৬২, Flash DB ৪৭/৪৭, Homework DB ৩১/৩১, Windows production mock upload ৫৬/৫৬ ও Student Practice DB ৩/৩। Homework first photo timer, final idempotence ও private photo access suite-এ cover হয়েছে। [Browser](../.data/student-v4-phase7/regression/browser-results.json) · [Flash HTTP](../.data/student-v4-phase7/flash-http.log) · [Homework DB](../.data/student-v4-phase7/pg-homework.log) · [Production upload](../.data/student-v4-phase7/homework-http.log) · [Practice DB](../.data/student-v4-phase7/pg-practice.log)
- **Active assessment privacy recheck।** Broad rerun-এর তিনটি failure পুরোনো/terminal exercise fixture-এর সঙ্গে দেখা গেছে। Direct probe-এ ওই rows `EXPIRED` ছিল। নতুন `IN_PROGRESS` fixtures নিয়ে Phase 06 baseline ও Phase 07 build-এ Standard, Challenge, Review ও Exam-এর আটটি করে HTML/RSC response-এ public question props মিলেছে এবং grading fields ছিল না। Fresh final-build regression-এ ৬/৭ পাস। QA-তে আগে থেকে খোলা seeded Review attempt থাকায় Retry control সঠিকভাবে অনুপস্থিত ছিল। ওই fixture বন্ধ করে Retry policy-র targeted retest পাস। Completed answer review owner scoped ছিল। [First broad regression](../.data/student-v4-phase7/assessment-privacy.json) · [Expired fixture trace](../.data/student-v4-phase7/assessment-privacy-expired-3553.json) · [Fresh baseline](../.data/student-v4-phase7/assessment-privacy-probe-3554.json) · [Fresh current](../.data/student-v4-phase7/assessment-privacy-probe-3553.json) · [Final regression](../.data/student-v4-phase7/assessment-closeout.json) · [Retry retest](../.data/student-v4-phase7/assessment-retry-retest.json)
- **Final-build preview samples।** Institute ও Global প্রথম page-এ ২০টি করে rendered row। Local warmed RSC response body যথাক্রমে ৫৫,৭৬২ ও ৫৬,৫৩৬ bytes। প্রতি route-এ তিনটি sample নিয়েছি। এটি local synthetic data ও response envelope-এর মাপ। [Preview measurement](../.data/student-v4-phase7/preview-http.json)

## Design evaluation

- **Visual craftsmanship ১৩/১৫।** দুই context-এর পৃথক semantic surface ও aligned hierarchy আছে। ৩৯০ px-এ প্রথম Institute row baseline ৯০৯ px থেকে ৭৯৩ px-এ এসেছে।
- **Originality ও Atelier identity ৮/১০।** Abacus bead rule, Geist numeric emphasis ও institute palette existing V4 foundations ব্যবহার করে।
- **Personal rank ১৪/১৫।** Page একে নিজের position আছে, page দুইয়ে `You` row-এর shortcut আছে, unranked অবস্থায় কোনো fictitious rank নেই।
- **Leaderboard readability ১৪/১৫।** Desktop table এবং mobile labelled metrics। সমান best time ও দীর্ঘ নামসহ review হয়েছে।
- **Institute/Global differentiation ৯/১০।** Institute/group identity একদিকে, Global-এ canonical step ও institute label।
- **Filter ও qualification ৯/১০।** GET semantics বজায় রেখে Global step select, explicit qualification disclosure, page-aware links ও reset।
- **Mobile ৯/১০।** Nine-width matrix, ৩২০ px palette reflow, landscape ও scroll clearance verified। Real device QA বাকি।
- **Accessibility ৮/১০।** চার automated scan, keyboard path, named links, table roles ও ৪৪ px controls যাচাই হয়েছে। Physical assistive technology ও full WCAG audit বাকি।
- **Interaction ও performance ৪/৫।** Server-rendered ২০ row cap, no new packages এবং preload পুরো board টানে না। DB leaderboard এখনও সম্পূর্ণ scope গণনা করে। Production load benchmark করা হয়নি।

**মোট ৮৮/১০০।** Ranking integrity ও privacy independent acceptance gates।

## Files

- বদলেছে `app/student/ranking/page.tsx`, `app/student/ranking/global/page.tsx`, `components/student/student-standings.tsx`, `components/student/ranking-tabs.tsx`, `components/student/ranking-filters.tsx` ও `components/student/global-ranking-filters.tsx`।
- যোগ হয়েছে `app/student/ranking/{layout,loading,error}.tsx`, `app/student/ranking/ranking-workspace.css`, `lib/student-ranking-view.ts`, `lib/student-ranking-view.test.ts` ও এই report।
- `components/student/global-ranking-step-tabs.tsx` সরানো হয়েছে। Canonical step selection এখন একই Global filter form-এ।
- Canonical handover ও progress আপডেট হয়েছে। Studies, photos, logs, test fixtures ও browser evidence local ignored `.data/`-তে।

## Local preview ও handover

- [Institute Ranking](http://127.0.0.1:3552/student/ranking) · [Global Elite Ranking](http://127.0.0.1:3552/student/ranking/global?step=1)
- Synthetic Student `student@dashboard.invalid`, password `Dashboard-Local-QA-2026!`। Top position-এর জন্য `peer-1@dashboard.invalid` এবং unranked-এর জন্য `empty@dashboard.invalid`, একই synthetic password। Server বন্ধ থাকলে repo root থেকে `node .data/ranking-v4-final-server.mjs` চালান। এটি loopback PostgreSQL fixture ও local production build ব্যবহার করে।
- [Gallery](../.data/student-v4-phase7/index.html) · [Institute desktop](../.data/student-v4-phase7/screens/final-institute-1440-light.png) · [Global mobile dark](../.data/student-v4-phase7/screens/final-global-390-dark.png) · [Global personal row](../.data/student-v4-phase7/screens/global-page-two.png)
- Physical Android/iOS, native screen reader, real carrier/PWA install এবং Linux x64 runtime **NOT VERIFIED**। Global ranking-এর existing public-to-eligible-Students identity policy ব্যবহার হয়। Separate geography বা progress claims যোগ হয়নি।
- Final HEAD `5ccbc068bb2e57cd9152cf13d2519165854f0b3c`। Staged ০। Working tree-তে ৮ modified, ১ removed ও ৭ untracked file। Exact paths inventory-তে। [Final Git status](../.data/student-v4-phase7/git-final.txt)

Phase 07 visual approval অপেক্ষমাণ। Phase 08 শুরু, commit, push বা deployment করা হয়নি।
