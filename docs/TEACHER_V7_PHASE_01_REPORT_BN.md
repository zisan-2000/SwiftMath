# SwiftMath V7 Teacher · Signature Experience Phase 01

**তারিখ** ১১ ডিসেম্বর ২০২৬, ঢাকা। **Baseline** `8b357be`।

Phase 01-এ Teacher AppShell, Teacher Design System V1.0 এবং তিনটি বাস্তব workflow তৈরি করা হয়েছে। নতুন shell Teacher route-এর জন্য opt-in। Student, Admin ও Super Admin নিজেদের existing shell ব্যবহার করে। [Teacher route inventory ও Phase 02 route blueprint](TEACHER_V7_PHASE_01_AUDIT_BN.md)

**Readiness — READY WITH CONDITIONS।** Local reference workflow ও regression gates সম্পন্ন। Phase 02 শুরু করার আগে visual approval প্রয়োজন। Physical-device ও staging checks release follow-up হিসেবে আছে। [Final refinement-এর evidence ও scorecard](#phase-01-final-refinement)

## Design direction

**Signature SwiftMath** আসল institute branding-এর পাশে Teacher-এর নিজস্ব editorial পরিচয় রাখে। Warm paper surface, Iris actions, tabular numbers এবং ছোট abacus detail-এর মাধ্যমে Dashboard-এর পরের কাজ আলাদা হয়। Light ও Dark-এর palette পৃথকভাবে নির্ধারিত। Dashboard-এর featured action কাজের অবস্থা অনুসরণ করে। Directory-তে ruled list এবং Homework-এ private work preview মুখ্য।

- **A · Editorial Precision।** কম decoration ও dense list। দ্রুত scan করা যায়, তবে classroom review-এর জন্য স্বতন্ত্র জায়গা কম ছিল। [Light](../.data/teacher-v7-phase01/screens/concept-a-light.png) · [Dark](../.data/teacher-v7-phase01/screens/concept-a-dark.png)
- **B · Intelligent Workspace।** Classroom metrics আগে, grouping ও trend বোঝা সহজ। Pending review খুঁজতে আরও একটি স্তর পড়তে হয়। [Light](../.data/teacher-v7-phase01/screens/concept-b-light.png) · [Dark](../.data/teacher-v7-phase01/screens/concept-b-dark.png)
- **C · Signature SwiftMath।** একই sample data-এ review queue সরাসরি সামনে। Search ও filters পাশাপাশি, photo সামনে রেখে score দেওয়া যায়। এই direction বেছে নিয়ে A-এর list density ও B-এর সীমিত summary reuse করেছি। [Light](../.data/teacher-v7-phase01/screens/concept-c-light.png) · [Dark](../.data/teacher-v7-phase01/screens/concept-c-dark.png) · [Interactive local concepts](../.data/teacher-v7-phase01/concepts.html)

## Design system ও component guide

- [teacher-v7.css](../app/teacher/teacher-v7.css) · `--tv7-*` tokens background, surface/elevation, ink/muted, border, accent/focus, selected, semantic states ও chart accent নির্ধারণ করে। 4px spacing scale, 48px practical touch target, safe-area insets, tabular numerals এবং 160ms interaction transition আছে। `prefers-reduced-motion` animation বন্ধ করে। Institute logo, shared branding variables ও theme preference বজায় আছে।
- Editorial headings-এ Georgia, UI-তে existing optimized Geist এবং Bengali system fallback রাখা হয়েছে। Noto Bengali নামে optional fallback আছে। অতিরিক্ত webfont download যোগ হয়নি। Bengali glyph rendering platform-এর installed fonts অনুসরণ করে।
- [TeacherAppShell](../components/teacher/v7/app-shell.tsx) · Shared brand, account menu, theme, notification sync, skip link এবং contextual back reuse। Desktop sidebar এবং mobile bottom navigation viewport অনুযায়ী বদলায়। `/account` shared route। Group review-এর back link নির্দিষ্ট Homework workspace-এ নিয়ে যায়।
- [Navigation](../components/teacher/v7/navigation.tsx) · Home সরাসরি link। Classes, Tasks, Insights এবং More accessible Radix sheets খুলে। Permission-denied Reports, Ranking ও Activity এবং unavailable Flash entry লুকানো হয়। Notification bell header-এ। Path-derived active section deep link-এ কাজ করে। Photo dialog browser Back দিয়ে বন্ধ করা যায়। Navigation sheet Escape, Close ও backdrop সমর্থন করে; browser Back app-এর regular route history অনুসরণ করে।
- [Reusable preview](../.data/teacher-v7-phase01/components.html) · Surface, status, focus, list ও filters। New routes-এ shared `Button`, `Input`, `Dialog`, `EmptyState`, `StudentSearch` এবং `HomeworkReviewForm` reuse করুন। Teacher-only styles `.tv7` scope-এর মধ্যে রাখুন।

## তিনটি reference workflow

- **Teaching desk** · Real group/student counts, অনুমোদিত SUBMITTED count, direct Homework History queue, group-scoped next exam এবং অনুমোদিত Flash shortcut। Existing class attention ও practice analytics আছে। [Dashboard route](../app/teacher/page.tsx) · [Composition](../components/dashboard/teacher-dashboard.tsx)
- **Student Directory** · Accessible natural list, instant name/contact search, group ও academic level filters, Academic Level এবং Practice Level আলাদা। Directory-তে email আর render বা serialize হয় না। Contact number existing search input হিসেবে ব্যবহৃত হয়; account details student profile-এ দেখা যায়। একাধিক group-এ Add Student teacher-কে group বেছে নিতে দেয়। [Directory route](../app/teacher/students/page.tsx) · [List](../components/teacher/teacher-students-table.tsx)
- **Homework review** · একটি student record সামনে আসে, previous/next এবং roster index আছে। Private final/first photo, zoom, turn, timing, score, comment, review outcomes ও attempt history বজায় আছে। Draft-এর সময় confirmation এবং reconnect guard আছে। Draft server finalization পর্যন্ত memory-তে থাকে। Native tab close, app suspension এবং browser-এর same-document Back-এ warning browser-dependent। [Occurrence route](../app/teacher/groups/%5BgroupId%5D/homework/%5BoccurrenceId%5D/page.tsx) · [Viewer](../components/homework/homework-photo-viewer.tsx) · [Form](../components/homework/homework-review-form.tsx)

Dashboard-এর দুইটি নতুন read একই institute scope ও Teacher group assignment ব্যবহার করে। Existing route guards, historical Homework scope, private photo endpoint, grading action, optimistic review timestamp, exam ও Flash rules, reports and Prisma schema বজায় আছে। কোনো migration দরকার নেই।

**Integration files।** `components/app-shell.tsx`, `teacher-page-shell.tsx`, `teacher-group-shell.tsx`, `teacher-group-sub-nav.tsx`, `report-builder-page.tsx` ও `flash-pages.tsx` Teacher opt-in করে। `app/teacher/layout.tsx`, `loading.tsx` ও `error.tsx` styling এবং route fallback দেয়। `server/teacher.ts` directory projection ছোট করে। `student-search.tsx`, `header-actions.tsx`, `user-menu.tsx` এবং `pwa-shell.tsx` shared interfaces-এ scoped options ব্যবহার করে। নতুন navigation resolution test ও Dashboard scope assertions নতুন read paths যাচাই করে।

## Visual evidence

[Before/after comparison gallery](../.data/teacher-v7-phase01/review.html)

- **Dashboard** · [৩৯০ আগে](../.data/teacher-v7-phase01/screens/before-dashboard-390-light.png) → [পরে](../.data/teacher-v7-phase01/screens/after-dashboard-390-light.png) · [৩২০ Dark](../.data/teacher-v7-phase01/screens/after-dashboard-320-dark.png) · [১৪৪০ Light](../.data/teacher-v7-phase01/screens/after-dashboard-1440-light.png)
- **Directory** · [৩৯০ আগে](../.data/teacher-v7-phase01/screens/before-directory-390-light.png) → [পরে](../.data/teacher-v7-phase01/screens/after-directory-390-light.png) · [৭৬৮ Dark](../.data/teacher-v7-phase01/screens/after-directory-768-dark.png)
- **Review** · [৩৯০ আগে](../.data/teacher-v7-phase01/screens/before-review-390-light.png) → [পরে](../.data/teacher-v7-phase01/screens/after-review-390-light.png) · [১৪৪০ Dark](../.data/teacher-v7-phase01/screens/after-review-1440-dark.png)

## Performance

Local production Chromium, ৩৯০×৮৪৪, ৪× CPU throttle, ১২৫ ms latency ও ২.৫ Mbps downlink। একই synthetic teacher ও assignment। চারটি load-এর প্রথমটি বাদ দিয়ে median। Baseline ও candidate-এর সময়ে host load সমান ছিল না, তাই এই পার্থক্যকে production speedup হিসেবে ধরা হয়নি।

- **Teaching desk** · Median LCP 2,508 → 432 ms, TTFB 129 → 145 ms, CLS ০।
- **Directory** · LCP 752 → 384 ms, TTFB 163 → 153 ms, CLS ০। তিনটি input run-এর reported maximum interaction duration-এর median 240 → 64 ms। এটি সীমিত keyboard sample, field INP pending।
- **Homework Review** · LCP 876 → 400 ms এবং TTFB 162 → 154 ms। প্রথম candidate-এ photo preview লোডে CLS ০.১০৮ হয়েছিল। Preview-এর responsive height আগে থেকে রেখে, image ওই জায়গায় contain করার পর rebuild-এর তিনটি run-এ CLS ০ এসেছে।

Initial route JS gzip Teaching desk 240,694 → 244,657 B, Directory 125,591 → 129,533 B, Review 115,775 → 121,008 B। Initial CSS gzip 22,182 → 26,077 B। Production server/client output scan-এ concept এবং synthetic fixture marker নেই। [Baseline samples](../.data/teacher-v7-phase01/perf-3606.json) · [Final samples](../.data/teacher-v7-phase01/perf-3605.json) · [Preview fix-এর আগের samples](../.data/teacher-v7-phase01/perf-before-preview-reserve.json) · [Bundle evidence](../.data/teacher-v7-phase01/bundle.json)

## Technical verification

- **TypeScript ও Windows production build** pass। **ESLint** ০ error, আগের ৬ warning। **Vitest** ৬৪১ passed, ১৩০ configured skips, ০ fail। প্রথম run-এ নতুন Dashboard query mock অনুপস্থিত ছিল। Scope assertion যোগ করার পর focused run ৩১/৩১ পাস। Full run-এ parallel Flash timing timeout হলে একই assertions এবং timeout রেখে এক worker-এ rerun সফল। [Build](../.data/teacher-v7-phase01/build.log) · [ESLint](../.data/teacher-v7-phase01/lint.log) · [Full tests](../.data/teacher-v7-phase01/unit.log) · [Focused](../.data/teacher-v7-phase01/focused.log)
- **Isolated PostgreSQL** Group Assignments ২২/২২, Homework Uploads ৩১/৩১ এবং Reports ১২/১২। মোট ৬৫ pass। Test source DB fingerprint অপরিবর্তিত ছিল। প্রথম concurrent group suite setup timeout-এর পরে isolated rerun পাস। Default Vitest-এর ১৩০ skip database-dependent। এই phase-এ সংশ্লিষ্ট ৬৫টি আলাদা instance-এ চালানো হয়েছে। [Assignments](../.data/teacher-v7-phase01/db-group-assignments.log) · [Homework](../.data/teacher-v7-phase01/db-homework-uploads.log) · [Reports](../.data/teacher-v7-phase01/db-reports.log)
- **PWA smoke** · Local production manifest, service worker ও sign-in entry পাস। PWA reconnect-এ কেবল active student photo upload বা unsaved Teacher review-এর জন্য full reload থামে। Student photo viewer-এর default behavior ও staff rules shared release check-এ রাখা হয়েছে। [PWA smoke](../.data/teacher-v7-phase01/pwa.log)
- **Responsive ও accessibility** · ৩টি reference × ১২ width × ২ theme = ৭২ case, document ও content overflow শূন্য। ৩৯০ px-এর ছয়টি WCAG-tagged axe scan-এ violation শূন্য। First matrix-এর contrast ও accessible-name findings ঠিক করার পরে আবার scan হয়েছে। Keyboard, simulated keyboard viewport shrink, dialog focus loop, focus restoration, landscape, forced colors ও ২০০% text পরীক্ষাও হয়েছে। [Baseline ২৪ case](../.data/teacher-v7-phase01/before-matrix.json) · [Final matrix](../.data/teacher-v7-phase01/after-matrix.json) · [প্রথম findings](../.data/teacher-v7-phase01/initial-matrix.json)
- **Authenticated browser** · আটটি workflow-এর সমন্বিত coverage PASS। Dashboard queue/next exam, mobile navigation, directory filters, Homework photo inspection, draft ও decimal score save, denied roles/group/photos, অন্য তিন role-এর shell এবং ২০০% reflow। Final-photo fault injection সাধারণ browser context-এ প্রত্যাশিত request ধরতে পারেনি। Service worker block করে আলাদা private First Photo request-এ 503 inject করলে UI error ও reopen retry দুইটিই পাস করেছে। Denied streamed Next.js page HTTP 200 পেতে পারে। পরীক্ষায় “Page not found” এবং HTML/RSC-তে private record অনুপস্থিত ছিল। Private photo endpoint সরাসরি 404 দিয়েছে। [Workflow log](../.data/teacher-v7-phase01/workflows.log) · [Photo-focused rerun](../.data/teacher-v7-phase01/preview-final.log) · [Photo error screenshot](../.data/teacher-v7-phase01/screens/after-review-photo-error-390-light.png)

## Phase 02 blueprint

Visual sign-off-এর পরে audit-এর route inventory অনুসারে Classes → Tasks → Insights → More ক্রমে কাজ করা যাবে। প্রথমে assigned groups, student detail ও class marks-এর editable forms; এরপর exam windows, homework setup/global history এবং shared report workspace; সবশেষে ranking/analytics, Notifications, Activity এবং Flash administrative views। Media, permissions ও data contracts একই রেখে প্রতিটি area-তে loading/empty/denied states এবং keyboard/viewport checks সঙ্গে নিতে হবে। Flash presentation focused route, shared Account এবং Student workflows আলাদা regression path হিসেবে থাকবে। [Exact route mapping](TEACHER_V7_PHASE_01_AUDIT_BN.md#verified-route-and-workflow-inventory)

## Release verification সীমা

- Physical Android ও iPhone, installed PWA, TalkBack/VoiceOver, gesture insets এবং native keyboard-এর যাচাই pending। Chromium mobile emulation-এ পাওয়া ফলগুলো device pass হিসেবে গণনা করা হয়নি।
- Private photos browser-এর existing authorized route দিয়ে synthetic local storage থেকে এসেছে। Real-device private Blob inspection, slow mobile network ও OS suspend/resume আলাদা staging smoke-এ যাচাই করতে হবে।
- Production traffic-এর LCP/CLS/INP field data, low-end device-এর sustained frame rate ও Linux-native Sharp file tracing বর্তমান Windows run-এ পাওয়া যায়নি। Stakeholder visual sign-off pending।
- Visual approval-এর আগে ৩২০/৩৯০ মোবাইলে Light/Dark এবং actual Android/iOS PWA দিয়ে Classes sheet, search keyboard, First/Final viewer, score save এবং browser Back দেখুন। Teacher-এর বাইরে Student, Admin ও Super Admin-এর own shell একইভাবে ব্যবহারযোগ্য কি না দেখুন।

## Quality scorecard

ক্রমটি হলো visual / ২৫, usability / ২৫, mobile / ২৫, performance / ১০, function / ৫, accessibility / ৫, motion / ৫।

- **Dashboard ৮৬/১০০** · ২৩ + ২২ + ২০ + ৮ + ৫ + ৪ + ৪। বাস্তব Homework queue ও next exam প্রথম screen-এ। Existing analytics নিচে। Visual inspection এবং synthetic route timing ব্যবহার হয়েছে। Long-session device ও field performance pending।
- **Directory ৮৮/১০০** · ২২ + ২৪ + ২০ + ৯ + ৫ + ৪ + ৪। Responsive roster, contact search, দুই filter ও authorized student profile হাতে এবং browser automation-এ দেখা হয়েছে। Installed PWA keyboard ও Bangla screen reader pending।
- **Homework Review ৮৭/১০০** · ২৩ + ২৩ + ২০ + ৮ + ৫ + ৪ + ৪। Photo inspection ও grading এক workflow-তে। Locally zoom, rotate, retry, draft warning, reconnect এবং saved feedback যাচাই করা হয়েছে। Physical photo readability ও OS suspend pending।
- **AppShell ও navigation ৮৬/১০০** · ২২ + ২৩ + ২০ + ৮ + ৫ + ৪ + ৪। Compact dock, tablet layout, desktop sidebar, active route, focus restoration ও permission-filtered sheets। Native gestures ও full scroll position restoration-এর device evidence pending।
- **Design System V1.0 ৮৫/১০০** · ২৩ + ২২ + ১৯ + ৮ + ৫ + ৪ + ৪। তিনটি study, পৃথক appearance tokens, documented reuse এবং verified browser references। Full Teacher Portal rollout Phase 02-এর পরিধি।

৯৮–৯৯ লক্ষ্য এই evidence দিয়ে দাবির সুযোগ নেই। Initial findings অনুসারে text contrast, accessible account name, review density, photo sizing ও keyboard behavior পুনরায় refine করা হয়েছে। Scores-এ visual inspection, automated results ও pending real-device fit আলাদা করে বিবেচিত হয়েছে।

## Phase 01 Final Refinement

**১১ ডিসেম্বর ২০২৬ · ঢাকা।** Signature SwiftMath-এর তিনটি reference workflow ও Teacher shell-এর final refinement। নিচের ফল initial Phase 01 section-এর পরে পাওয়া। [Prioritized audit](TEACHER_V7_PHASE_01_AUDIT_BN.md#final-refinement-audit--১১-ডিসেম্বর-২০২৬) · [তিন সংস্করণের gallery](../.data/teacher-v7-refine/index.html)

### Workflow ও design guide

- **AppShell।** Mobile dock-এর Classes, Tasks ও Insights বিদ্যমান Groups, Homework ও authorized Reports/Ranking-এ সরাসরি নেয়। সংশ্লিষ্ট root-এ sibling link থাকে। Group detail ও Homework Review contextual back ব্যবহার করে। More একটি bounded Radix sheet। Initial dialog-এর centered translate কাটাতে Teacher sheet নিজস্ব positioning ব্যবহার করে। Photo viewer Back-এ বন্ধ হয়। Review roster navigation একই browser history entry-তে শুধু scroll offset রাখে, যাতে পরের সংক্ষিপ্ত submission থেকে আগের লম্বা review-তে ফেরা যায়। [Navigation](../components/teacher/v7/navigation.tsx) · [Review navigation](../components/teacher/v7/homework-review-navigation.tsx)
- **Teaching Desk।** এক লাইনের title ও greeting-এর পরে pending review, real classroom counts, next exam ও দ্রুত কাজ। Permission থাকলে শূন্য pending-এ “Reviews up to date” দেখা যায়। Install App existing control হিসেবে Up next-এ আছে। Existing charts নিচে থাকে। [Dashboard](../components/dashboard/teacher-dashboard.tsx)
- **Directory।** Add Student title-এর পাশে। Search, group ও academic-level filter প্রথম screen-এ। Selected filters-এর accent এবং explicit label আছে। Roster list-এ group, academic level ও practice level পৃথক line-এ। Mobile-এ names wrap করে এবং tablet-এ metadata পাশে। [Directory](../components/teacher/teacher-students-table.tsx)
- **Homework।** First/Final tab-এ একই reserved preview। Open viewer-এ zoom, rotate, loading এবং retry। Go to score decimal field-এ focus দেয়। Offline বা network error-এ form message ও in-memory draft থাকে। Save-এর confirmation server action সফল হলে আসে। Save & Review Next মূল্যায়নে explicit Save, confirmation, তারপর Next রাখা হয়েছে। Revalidation বা filter বদলালে visible queue বদলাতে পারে এবং অজান্তে অন্য student-এ চলে যাওয়ার ঝুঁকি থাকে। Existing action, score range, conflict timestamp, private photo URL ও review permission ব্যবহৃত হয়েছে। [Review route](../app/teacher/groups/%5BgroupId%5D/homework/%5BoccurrenceId%5D/page.tsx) · [Photo switch](../components/teacher/v7/homework-photos.tsx) · [Review form](../components/homework/homework-review-form.tsx)
- **Tokens।** Georgia কেবল Teaching Desk title-এ। Operational headings ও controls-এ Geist। Windows-এ Bengali fallback হিসেবে Nirmala UI এবং Linux/Android-এ available Noto Bengali বা system fallback ব্যবহৃত হয়। Browser screenshot-এ বাংলা নাম ও `১,২৩৪.৫` দেখা গেছে। iOS glyph rendering device QA-তে থাকবে। Light paper ও dark surfaces ink, selection এবং state tokens ধরে। ৪৮ px touch target, safe-area padding, tabular numbers ও ১৬০ ms color/position transitions reuse করুন। Reduced motion-এ সংশ্লিষ্ট animations বন্ধ হয়। [CSS](../app/teacher/teacher-v7.css) · [Typography studies](../.data/teacher-v7-refine/index.html#states)

### Physical-device ও staging checklist

- Android Chrome থেকে install করে launcher দিয়ে খুলুন। iPhone-এ Safari Add to Home Screen দিয়ে একই flow করুন। Light/Dark-এ dock, gesture inset, ৩২০–৩৯০ px portrait এবং landscape-এ More sheet, Back ও focus দেখুন। Native Back দিয়ে photo viewer বন্ধ করে একই review-এ ফিরুন।
- Directory-তে বাংলা/দীর্ঘ নাম লিখুন, Group/Academic Level বদলান, ফলের সংখ্যা শুনুন এবং student profile খুলুন। TalkBack/VoiceOver-এ active section, search label, photo switch ও focus return শুনুন। ফোনে ২০০% text এবং keyboard খোলা অবস্থায় score ও comment save controls ব্যবহার করুন।
- Staging-এ synthetic First/Final Blob photos ১×/৩× zoom ও rotate করুন। Slow mobile network, 503, reconnect, expired session, tab close এবং OS suspend/resume-এর পর draft আচরণ আলাদাভাবে দেখুন। কোনো draft browser memory বা tab session হারালে পুনরায় লিখতে হবে। Browser Back ও close prompt platform-specific।
- একাধিক authorized Teacher একই review edit করে conflict দেখুন। Unassigned teacher/অন্য institute দিয়ে URL ও photo request denied কি না দেখুন। Staging Linux runtime/Sharp tracing, real private Blob, installed PWA storage/privacy এবং sustained low-end scrolling release check। Field INP/LCP production telemetry থেকে নিতে হবে।

**নিশ্চিত session সীমা।** Local browser-এ form খোলার পরে session cookie সরিয়ে Approve করলে protected POST `307` পেয়েছে। Next.js workspace error boundary দেখিয়েছে এবং তখনকার memory draft চলে গেছে। Private photo-ও Login redirect পেয়েছে। আগে ও পরে PostgreSQL review-এর score, status, comment ও timestamp মিলেছে। Re-login-এর মধ্যে draft recovery একটি UX follow-up। [Initial browser scenario](../.data/teacher-v7-refine/session-expiry.log) · [HTTP ও database evidence](../.data/teacher-v7-refine/session-observe-final.log)

### Final verification

- **Production build, TypeScript, ESLint ও PWA smoke পাস।** ESLint-এ ০ error এবং আগের ৬ warning। Local Windows production output-এর JS/HTML/RSC scan-এ study ও synthetic fixture markers অনুপস্থিত। Next copy workspace multiple-lockfile warning এবং Linux Sharp trace skip report করেছে। [Build](../.data/teacher-v7-refine/build-closeout.log) · [ESLint](../.data/teacher-v7-refine/lint-closeout.log) · [PWA](../.data/teacher-v7-refine/pwa-closeout.log)
- **Vitest ৬৪১ passed, ১৩০ configured skips, ০ failed।** Initial run-এ queue copy assertion পুরোনো ছিল। Count ও বাক্য একসঙ্গে render করে এবং expected copy update করে focused ৩১/৩১ পাস। একটি concurrent build run-এ Recharts test বিদ্যমান timeout অতিক্রম করেছিল। Assertion ও timeout রেখে isolated chart suite ৬/৬ এবং final full rerun পাস। [Final full suite](../.data/teacher-v7-refine/unit-final-rerun.log) · [Initial full suite](../.data/teacher-v7-refine/unit-initial.log) · [Timed run](../.data/teacher-v7-refine/unit-closeout.log) · [Focused](../.data/teacher-v7-refine/focused-final.log) · [Chart rerun](../.data/teacher-v7-refine/chart-rerun.log)
- **Isolated PostgreSQL ৬৫/৬৫।** Assignments ২২, Homework Uploads ৩১, Reports ১২। আলাদা localhost databases-এ suites চলেছে। Harness read-only fingerprint-এ source fixture data অপরিবর্তিত। [Assignments](../.data/teacher-v7-refine/db-group-assignments.log) · [Homework](../.data/teacher-v7-refine/db-homework-uploads.log) · [Reports](../.data/teacher-v7-refine/db-reports.log)
- **Responsive ৭২/৭২।** ৩ route × ১২ width × Light/Dark। Document/content overflow ০। ছয়টি reference এবং More-এর দুই theme-এর axe scan-এ violation ০। Forced colors, ২০০% text, landscape ও keyboard viewport shrink-এর কাজ Chromium-এ পরীক্ষা হয়েছে। [Matrix ও axe](../.data/teacher-v7-refine/after-matrix.json) · [Landscape/keyboard evidence](../.data/teacher-v7-refine/index.html#states)
- **Authenticated browser।** ৯ workflow পাস। Review preview First/Final, Back/focus, 503→retry, offline→reconnect, decimal save readback, long→short→Back-এ y=৩১০ → ৩১০, denied group/role, Student/Admin/Super navigation যাচাই হয়েছে। Session হারানোর UX scenario-র একটি assertion ব্যর্থ হয়েছিল। Targeted follow-up-এ access ও PostgreSQL integrity পাস, draft recovery সীমা উপরে নথিভুক্ত। [Final workflow log](../.data/teacher-v7-refine/workflows-closeout.log) · [Initial run](../.data/teacher-v7-refine/workflows-initial.log) · [Scroll reproduction](../.data/teacher-v7-refine/workflows-rerun2.log)
- **Visual gallery।** ৩ route × ৬ requested width × ২ theme × ৩ eras। Pending/caught-up, filtered/empty/Bengali roster, loading/offline/503, zoom/rotate ও simulated grading keyboard-এর আলাদা screenshot আছে। ৩৯০ px-এ Desk CTA প্রায় y=৩০৭→২৩৮, roster প্রথম row ৪১০→৩৭০ ও photo preview box ৪৩৮→৪২৮। Native confirmation browser chrome হওয়ায় test log ও unsaved-state screenshot evidence রাখা হয়েছে। [Comparison gallery](../.data/teacher-v7-refine/index.html)

### Matched lab performance

Initial ও refined production build একই local fixture ও ৩৯০×৮৪৪ Chromium profile-এ মাপা হয়েছে। ৪× CPU, ১২৫ ms latency, ২.৫ Mbps downlink। প্রতিটি route/build-এ চারটি load, প্রথমটি warm-up হিসেবে বাদ। Host load পরিবর্তনশীল ছিল। [Raw measurements](../.data/teacher-v7-refine/comparison-perf.json)

- **Median LCP।** Teaching Desk ৩৬৪→৩৪০ ms, Directory ৩৩৬→৪৩৬ ms, Homework Review ৪১২→৪৭৬ ms। Directory ও Review lab median বেড়েছে। সব refined sample ২.৫ s-এর মধ্যে। Median TTFB ১২৭/১২৭/১২৭→১২৭/১২৮/১২৭ ms। Highest CLS ০.০৪৩৫→০.০১৪১। Review-এর প্রতিটি retained sample-এ CLS ০।
- **Directory keyboard interaction।** তিন sample-এর maximum interaction duration ৭২/৮৮/৬৪→৮০/২৮০/১১২ ms। Refined একটি sample ২০০ ms অতিক্রম করেছে। Field INP এবং long-session low-end device responsiveness এখনো মাপা হয়নি। পুরোনো দুই harness attempt expected match count ও hidden duplicate heading-এ থেমেছিল। [First attempt](../.data/teacher-v7-refine/perf-first.log) · [Second retry](../.data/teacher-v7-refine/perf-rerun.log) · [Completed run](../.data/teacher-v7-refine/perf-final.log)
- **Initial HTML-এ referenced unique JS/CSS assets, gzip bytes।** JS Desk ৪১৪,২২২→৪১৪,৩৯৮, Directory ২৯৯,০৯৮→২৯৯,৩৩০, Review ২৯০,৫৭৩→২৯১,৩৭১। Shared route CSS ২৬,০৭৭→২৬,৬৬৯। এই হিসাব HTML-এ listed preload-ও ধরে। পুরোনো report-এর initial script subset-এর সঙ্গে সংখ্যাগুলো সরাসরি তুলনীয় নয়। [Asset evidence](../.data/teacher-v7-refine/initial-assets.json)

### Final quality scorecard

একই rubric-এর ক্রম visual / ২৫, usability / ২৫, native mobile / ২৫, performance / ১০, function / ৫, accessibility / ৫, motion / ৫। এগুলো screenshot, workflow এবং local browser evidence-ভিত্তিক design assessment। Physical device ও stakeholder approval আলাদা gate।

- **Teaching Desk ৮৬ → ৯০।** ২৪ + ২৩ + ২২ + ৮ + ৫ + ৪ + ৪। Queue প্রথমে, next exam শুরুর screen-এ, permission-aware caught-up এবং real counts। Field performance pending। [Screenshot comparison](../.data/teacher-v7-refine/index.html#dashboard-light)
- **Directory ৮৮ → ৯২।** ২৩ + ২৫ + ২২ + ৯ + ৫ + ৪ + ৪। Heading actions compact, active filter স্পষ্ট, ২৫৪ row ও দীর্ঘ বাংলা নাম reflow/search পাস। Native keyboard ও screen reader pending। [Screenshot comparison](../.data/teacher-v7-refine/index.html#directory-light) · [Large roster test](../.data/teacher-v7-refine/additional.log)
- **Homework Review ৮৭ → ৯২।** ২৪ + ২৪ + ২২ + ৯ + ৫ + ৪ + ৪। একই preview-তে photo switch, decimal score focus, retry, draft এবং published grade browser-এ যাচাই। OS interruption recovery ও physical photo readability pending। [Screenshot comparison](../.data/teacher-v7-refine/index.html#review-light) · [Browser evidence](../.data/teacher-v7-refine/workflows-closeout.log)
- **AppShell ও Navigation ৮৬ → ৯১।** ২৩ + ২৪ + ২২ + ৯ + ৫ + ৪ + ৪। Primary route এক tap, More সম্পূর্ণ দৃশ্যমান, keyboard focus loop ও review Back scroll পরীক্ষিত। Android system Back, native safe areas এবং অন্য tab-এর independent scroll history যাচাই বাকি। [Initial and final sheets](../.data/teacher-v7-refine/index.html#states)
- **Design System ৮৫ → ৮৯।** ২৩ + ২৩ + ২১ + ৯ + ৫ + ৪ + ৪। Editorial ও operational typography আলাদা, contrast scan, reduced motion এবং shared controls reuse। Physical Bengali rendering ও অন্যান্য workflow-তে rollout pending। [Style tokens](../app/teacher/teacher-v7.css)

**Overall ৮৬.৪ → ৯০.৮।** ৯৫/১০০ target-এর জন্য প্রকৃত Android/iOS PWA, keyboard ও assistive technology, slow-network staging এবং stakeholder visual approval দরকার। Phase 02-এর route map প্রস্তুত। Phase 01-এর visual gate pending।
