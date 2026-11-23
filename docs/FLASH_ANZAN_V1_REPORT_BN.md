# Flash Anzan V1 — implementation ও verification report

তারিখ: ২২ নভেম্বর ২০২৬। Audit: [FLASH_ANZAN_AUDIT_BN.md](FLASH_ANZAN_AUDIT_BN.md)।

## Architecture ও existing system protection

Flash Anzan একই Next.js application-এর independent domain। Existing Better Auth, institute branding, RBAC overrides ও many-to-many teacher/group scope reuse হয়েছে। `PracticeMode`, `PracticeSession`, `ScheduledExam`, `Level`, practice grading, academic progression, Homework ও Class Performance engine পরিবর্তন করা হয়নি।

Flash services কখনো `User.currentLevelId` বা `User.academicLevelId` লিখে না। Progress শুধু `FlashAnzanProgress`-এ এবং level completion/promotion শুধু `FlashAnzanPromotion`-এ থাকে। Existing report/ranking-এ Flash score মেশে না। Teacher presentation কোনো attempt বা progression তৈরি করে না।

## সম্পন্ন V1 functionality

- Teacher/Admin question studio: একাধিক set, draft/publish, signed integer sequence, automatic sum, question add/edit/remove/duplicate/reorder এবং preview। Existing set edit optimistic revision check ব্যবহার করে; stale editor অন্যের changes overwrite করতে পারে না।
- তিনটি আলাদা millisecond setting: number interval, answer writing duration, question gap। Question অনুযায়ী override আছে। `1.6 seconds` supported। Invalid/out-of-bound configuration reject হয়। EACH mode-এ answer দেখার জন্য gap কমপক্ষে 0.5 seconds; END mode-এ zero gap allowed।
- Teacher presentation: Ready → Countdown → numbers → answer writing → gap → next → completion; start/pause/resume/replay/exit, fullscreen, sound toggle, প্রতি question একবার beep, EACH/END answers এবং optional final list। কোনো Student answer input নেই।
- Playback `performance.now()` ও `requestAnimationFrame` ব্যবহার করে। Re-render-এ sequence নতুন করে শুরু হয় না। Stall-এ Teacher mode pause হয়; Student mode interrupted হয়। একই সংখ্যা পরপর এলে নতুন flash ও number counter দিয়ে আলাদা বোঝা যায়। Reduced-motion support আছে।
- Group ও individual assignment; original group/recipient scope, availability/due time, attempt limit, cancel/archive এবং immutable question/timing snapshot। Assignment request key, transaction lock ও unique constraint দিয়ে retry duplicate assignment তৈরি করে না।
- Student instructions, countdown, এক সময়ে একটি number, বড় numeric answer field, negative sign toggle, answer locking, saved result ও history। Blank/wrong/correct/negative answers server-side grade হয়।
- Server নির্ধারিত answer windows; browser clock score বা progression নির্ধারণ করে না। Server receipt time deadline যাচাই করে; database queue delay বৈধ answer-এর সময় কেটে নেয় না। Client clock synchronization-এ server processing time network delay থেকে আলাদা করা হয়েছে।
- Refresh/reopen, tab hide বা page exit-এ ongoing assessment interrupted হয়; timer restart বা replay হয় না। Fresh Start-এর একবারের client permit আছে; duplicate Start নতুন permit দেয় না। Interrupted attempt history-তে থাকে এবং level-up-এর জন্য qualify করে না। Retry attempt limit-এর পরবর্তী attempt ব্যবহার করে।
- Answer mode EACH-এ response lock হওয়ার পর সংশ্লিষ্ট answer প্রকাশ; END-এ terminal result-এর আগে answer keys client-এ যায় না। শুধু প্রয়োজনীয় current/upcoming sequence preload হয়। Teacher preview ও student assessment আলাদা।
- Independent Flash levels: accuracy, successful attempt count, consecutive passes, minimum question count, maximum interval, active level ordering, optional Teacher approval। Previous level পার না করে future level শুরু করা যায় না।
- Student-scoped PostgreSQL transaction advisory lock, unique promotion constraint ও idempotent locked answers দিয়ে concurrent Start/submission/level-up নিরাপদ। Assignment cancellation ও scoring এবং set edit ও snapshot creation-ও database locks দিয়ে coordinated।
- Rule snapshot থাকায় নতুন rule পুরোনো attempt-এর eligibility বদলায় না। Canceled/archived unfinished attempt qualify করতে পারে না; আগে সম্পন্ন result অক্ষত থাকে। দেরিতে result page খুললেও সময়মতো locked answers হারায় না।
- ব্যবহৃত level-এর order আর বদলানো যায় না; name/rules edit করা যায়। Curriculum edits ও progression shared/exclusive transaction locks দিয়ে coordinated। Student শেষ level সম্পন্ন করার পরে Teacher আরও level যোগ করলে পরবর্তী বৈধ assignment শুরু করার সময় নতুন level পাওয়া যায়; পুরোনো completion record অপরিবর্তিত রেখে `PATH_EXTENDED` audit event যোগ হয়।
- Student group change হলে original assignment group-ই staff history access-এর ভিত্তি। Current student group দিয়ে নতুন unrelated Teacher-কে পুরোনো results access দেওয়া হয় না। Student নিজের history এবং institute Admin institute history দেখতে পারেন।

## Permissions ও feature flag

নতুন capability: `flash_anzan:manage`, `assign`, `present`, `report`, `level_manage`, `start`, `submit`। Student শুধু own start/submit; Teacher ও institute Admin-এর staff capability role default অনুযায়ী। Existing DENY overrides কার্যকর। Student-এর ALLOW override staff role boundary অতিক্রম করতে পারে না। Disabled user/institute প্রতিটি trusted service entry-তে reject হয়।

Feature flag `FLASH_ANZAN_ENABLED` শুধু exact `true` হলে enabled; অন্যথায় disabled। Server shell flag/permission অনুযায়ী desktop/mobile navigation ও dashboard entry পাঠায়। Disabled অবস্থায় Flash pages 404 এবং Flash actions unavailable; অন্য module সচল। কোনো `.env` বা Vercel configuration পরিবর্তন করা হয়নি।

Staff-এর যেকোনো অনুমোদিত Flash capability থাকলে workspace entry দেখা যায়। Report permission DENY হলেও permitted set management/assignment বন্ধ হয় না; scores ও answer history query/প্রদর্শন থেকে বাদ যায়। Next 16-এর streamed `notFound()` response HTTP 200 হতে পারে—verification actual 404 boundary/digest ও Flash content অনুপস্থিতি যাচাই করে।

PWA-তে নতুন Flash routes এবং তাদের RSC/prefetch `NetworkOnly`; API/Server Action write caching নেই। Existing অন্য routes-এর caching policy অপরিবর্তিত।

Question library creator-scoped for Teacher; institute Admin institute-এর sets manage করতে পারেন। Shared group-এর assigned teachers original group scope অনুযায়ী assignment results, cancellation ও eligible promotion review করতে পারেন। Group assignment নিজে কোনো capability grant করে না।

## Database changes ও safety

নতুন ১০টি dedicated model:

1. `FlashAnzanSet`
2. `FlashAnzanQuestion`
3. `FlashAnzanLevel`
4. `FlashAnzanAssignment`
5. `FlashAnzanAssignmentRecipient`
6. `FlashAnzanAttempt`
7. `FlashAnzanAnswer`
8. `FlashAnzanProgress`
9. `FlashAnzanPromotion`
10. `FlashAnzanEvent`

Migration: `prisma/migrations/20261122010000_flash_anzan/migration.sql`। এটি transaction-wrapped additive DDL: শুধু Flash tables/indexes/constraints/functions/triggers। Existing table/field rename, record update, delete বা backfill নেই। Institute/User/Group-এর inverse relation Prisma-তে যুক্ত হয়েছে; তাদের existing scalar fields বদলায়নি।

Composite tenant foreign keys cross-institute linking প্রতিরোধ করে। Assignment snapshots ও scope immutable; locked answer snapshot পরিবর্তন করা যায় না। Audit events-এর UPDATE/DELETE/TRUNCATE database triggers দিয়ে বন্ধ। Database owner/superuser trigger disable করতে পারেন—এটি cryptographic tamper-proof storage-এর দাবি নয়।

Existing data-সহ group hard-delete বন্ধ রাখার existing checks-এ Flash assignment history count যুক্ত হয়েছে। History-সহ group delete চেষ্টা controlled `not-empty` result দেয়। Archive historical rows delete করে না।

কোনো migration source/production DB-তে apply করা হয়নি। Database tests প্রত্যেকবার নতুন local disposable PostgreSQL DB তৈরি করে existing migrations ও নতুন migration apply করেছে। Source DB-তে শুধু read-only integrity queries হয়েছে। Production Blob, credentials, sessions বা stored student data ব্যবহার/পরিবর্তন করা হয়নি।

## Changed files

Existing files এবং পরিবর্তনের কারণ:

- `prisma/schema.prisma`: independent models ও inverse relations।
- `lib/permissions.ts`: Flash capabilities, metadata ও role defaults।
- `components/app-shell.tsx`: server-controlled feature/permission gate ও dashboard entry।
- `components/nav/nav-config.ts`, `sidebar-nav.tsx`, `mobile-nav.tsx`: gated desktop/mobile navigation।
- `app/globals.css`: scoped Flash stylesheet import।
- `lib/pwa-runtime-caching.ts`, `lib/pwa-runtime-caching.test.ts`: শুধু নতুন Flash private pages/results-এর network-only policy ও regression।
- `server/admin.ts`, `server/teacher.ts`: Flash history-সহ group deletion guard।
- `package.json`, `scripts/test-class-performance-db.mjs`: isolated Flash database ও HTTP verification commands।
- `.github/workflows/ci.yml`: existing disposable PostgreSQL job-এ Flash integration suite। Remote CI এখানে চালানো হয়নি।

নতুন implementation files:

- `lib/flash-anzan.ts`: validation, signed arithmetic, timing windows, frame selection, missed-number detection ও independent eligibility helpers।
- `server/flash-anzan.ts`: authorization, set snapshots/revisions, assignment, scoring, progression, approvals, staff/student queries ও audit events।
- `server/flash-anzan-flag.ts`: default-off flag guard।
- `app/flash-anzan/actions.ts`: authenticated mutation/playback boundaries, safe errors ও cache invalidation।
- `components/flash-anzan/flash-pages.tsx`: existing AppShell reuse করে role pages।
- `components/flash-anzan/flash-studio.tsx`: question editor/preview; pending save-এ inputs locked, duplicate-click guard ও unsaved changes warning।
- `components/flash-anzan/flash-workspace-controls.tsx`: assignment, level configuration, approval, cancel/archive controls ও feedback।
- `components/flash-anzan/flash-presentation.tsx`: Teacher-only monotonic presentation player।
- `components/flash-anzan/flash-student-player.tsx`: Student assessment, server synchronization, numeric answers ও interruption policy।
- `components/flash-anzan/flash-audio.ts`: native Web Audio beep; Start gesture-এর audio activation route navigation-এ reuse।
- `components/flash-anzan/flash.css`: scoped responsive styles ও reduced motion।
- `prisma/migrations/20261122010000_flash_anzan/migration.sql`: reviewed additive migration।

নতুন routes:

- `app/teacher/flash-anzan/page.tsx`
- `app/teacher/flash-anzan/sets/[setId]/page.tsx` (`new`-ও এই route)
- `app/teacher/flash-anzan/sets/[setId]/play/page.tsx`
- একই তিনটি route `app/admin/flash-anzan/`-এর অধীনে।
- `app/student/flash-anzan/page.tsx`
- `app/student/flash-anzan/[attemptId]/page.tsx`

Verification files: `lib/flash-anzan.test.ts`, `components/flash-anzan/flash-player.test.ts`, `server/flash-anzan.integration.test.ts`, `scripts/test-flash-anzan-http.mjs`; audit ও এই report `docs/`-এ। নতুন runtime dependency নেই; lockfile পরিবর্তন নেই।

## Verification

Baseline: ৪৯২ PASS; ৮০ opt-in database tests default run-এ skipped।

Final results:

- PASS — `npx prisma validate`।
- PASS — `npx tsc --noEmit`।
- PASS — `npm run lint`: 0 errors; 7টি আগের unrelated warning। Changed Flash files-এর focused lint-এ warning/error নেই।
- PASS — `npm test -- --reporter=dot`: **532 PASS**, **119 opt-in DB tests SKIPPED**। ওই 119টি নিচে আলাদা isolated database runs-এ চালানো হয়েছে।
- PASS — `npm run test:flash-anzan:db`: **39 PASS / 0 FAIL**। Arithmetic/timing unit ও player interaction tests সাধারণ suite-এ অন্তর্ভুক্ত।
- PASS — Existing isolated DB regressions: group assignments **22**, class performance **15**, reports **12**, homework uploads **31**; মোট **80 PASS / 0 FAIL**।
- PASS — `npm run build`: production build, Sharp precheck ও TypeScript compile সম্পন্ন। Windows-এ Linux native trace check expectedভাবে skipped; Linux validation PASS বলা হচ্ছে না।
- PASS — `scripts/test-flash-anzan-http.mjs`: final production-mode run **49 PASS / 0 FAIL**। বাস্তব authenticated Server Actions দিয়ে publish → presentation → assignment → দুই Student attempt → server scoring → শুধু Flash level advance → result/history → existing pages → flag-off verification। এই run-এ Number interval 1.6s, answer duration 2s ও gap 5s; 10s answer duration আলাদা playback/component tests-এ যাচাই হয়েছে।
- PASS — feature flag **false** রেখে build করা application-এ runtime **true**, পরে **false**—দুই অবস্থা যাচাই হয়েছে। Off অবস্থায় server action denied, Flash UI absent এবং actual not-found boundary এসেছে।
- PASS — source local PostgreSQL-এর **31টি public table**-এর before/after read-only row-count/content fingerprint অভিন্ন। Isolated migration fixture-এর পুরোনো homework submission-ও অপরিবর্তিত। Academic/Practice level non-null ID অপরিবর্তিত থাকার পৃথক regression আছে।
- PASS — `git diff --check`।
- NOT RUN — actual browser visual/responsive QA, Android Chrome/PWA/iOS hardware audio/keyboard/fullscreen, remote Linux CI এবং hosted staging। Browser access host unavailable; Linux runner নেই। Synthetic DOM/HTTP tests-কে actual device verification বলা হচ্ছে না।

Local evidence: `.data/flash-final-complete-tests.log`, `.data/flash-final-complete-lint.log`, `.data/flash-final-complete-types.log`, `.data/flash-level-verified.log`, `.data/flash-existing-*.log`, `.data/flash-default-off-build.log`, `.data/flash-final-complete-http.log`, `.data/flash-http-1795350031545/results.json`। এগুলো gitignored test artifacts; কোনো credential/student photo নেই।

আবার isolated verification চালাতে local PostgreSQL source ব্যবহার করুন: `npm run test:flash-anzan:db`। Production build-এর পরে `npm run test:flash-anzan:http` চালানো যায়; script remote database refuse করে, নতুন local database তৈরি করে এবং dedicated local server বন্ধ করে। Source database migrate/seed/reset করে না।

## Browser UAT — সহজ acceptance scenario

শুধু test/staging database-এ migration apply, Prisma client generate এবং process-এ `FLASH_ANZAN_ENABLED=true` দিয়ে app চালু করুন। Production configuration নিজে থেকে বদলাবেন না।

1. Institute Admin একই group-এ দুই test Teacher assign করুন। Teacher `/teacher/flash-anzan` খুলুন। Flash 1: order 1, 80%, consecutive 2 passes, minimum 2 questions, max interval 2 seconds। Flash 2: order 2 তৈরি করুন।
2. `/teacher/flash-anzan/sets/new`: নাম `Daily Flash Practice`; Q1 `+4 -2 +7 -1`, Q2 `+5 -3 +7 -2`; calculated answer যথাক্রমে 8 ও 7। Interval 1.6s, answer 10s, gap 5s, sound on। Draft save, reload, edit, duplicate/reorder/remove এবং publish করুন।
3. Preview/Present: এক সময়ে একটি সংখ্যা, প্রতি question একবার beep, আলাদা 10s answer phase ও 5s gap। Teacher input/score থাকবে না। Pause/resume, replay, fullscreen, background pause ও EACH/END mode দেখুন।
4. Workspace থেকে প্রথমে entire group এবং আলাদা set/assignment দিয়ে individual student assign করুন। Recipient count ও individual isolation যাচাই করুন।
5. Student `/student/flash-anzan`: instructions পড়ুন, Start করুন, Q1-এ 8 এবং Q2-এ 7 lock করুন। END mode-এ completion-এর আগে correct answer থাকবে না। Result 100%; প্রথম pass-এ এখনও Flash 1। দ্বিতীয় qualifying attempt-এর পরে শুধু Flash 2। Academic/Practice level একই থাকবে।
6. EACH mode-এ question answer lock করার আগে correct answer থাকবে না, পরে ওই question-এর answer দেখা যাবে। Blank/wrong/negative answer এবং attempt limit পরীক্ষা করুন।
7. চলমান attempt refresh/background করুন: interrupted result; qualify করবে না। একই Start দুইবার চাপলে duplicate attempt হবে না। Saved result খুললে নতুন timer শুরু হবে না।
8. Teacher workspace-এ প্রতিটি recipient/attempt expand করে answers, percentage, status ও timing দেখুন। Approval required rule-এ pending promotion দ্বিতীয় assigned Teacher approve করুন; twice click-এ একবারই advance হবে।
9. Published set edit করেও আগের assignment/attempt-এর questions/timing/answers একই আছে দেখুন। দুই window-এ একই set edit করলে stale save conflict দেখাবে।
10. Student অন্য group-এ move করুন। Student নিজের পুরোনো results দেখবে; original group Teacher/Admin দেখবেন; শুধু নতুন group-এর unrelated Teacher পুরোনো result পাবেন না।
11. Cancel/Archive: নতুন attempt বন্ধ; পুরোনো completed result থাকে। Flash permission DENY, disabled user, wrong role ও cross-institute direct URL পরীক্ষা করুন।
12. Flag off করে restart করুন: navigation/dashboard entry নেই, Flash route 404, action denied; existing dashboard/practice/exam/homework/class performance/reports কাজ করে।

## Deployment ও recovery

- Status: **V1 implementation ও local acceptance complete; staging acceptance-এর জন্য প্রস্তুত**। Real-device/staging sign-off ছাড়া production-ready দাবি করা হচ্ছে না। Deployment/commit/push করা হয়নি।
- আগে backup/Neon test branch, migration SQL review এবং test restore প্রস্তুত করুন। অনুমোদিত environment-এ `npx prisma migrate deploy`, `npx prisma generate`, build ও smoke test করুন। Group deletion dependency check নতুন table ব্যবহার করে, তাই schema migration code deployment-এর আগে থাকতে হবে। Seed/reset চালাবেন না।
- প্রথমে flag disabled রেখে deploy করা যায়; staging UAT-এর পরে অনুমোদন নিয়ে feature enable করুন। App এবং database একই reviewed version-এ রাখুন।
- Installed PWA-তে নতুন service worker activate/update করে তারপর Flash চালু ও UAT করুন। আগে থেকে active পুরোনো worker নতুন route policy জানে না; rollout-এ worker update ধাপ বাদ দেওয়া যাবে না। Existing user-controlled service-worker update mechanism পরিবর্তন করা হয়নি।
- Rollback: flag off, প্রয়োজন হলে previous application version; নতুন tables/history রেখে দিন। Automatic down migration/drop বা পুরোনো student data repair নেই।
- বাস্তব Android Chrome/PWA/iOS, audio/fullscreen policies, slow/unstable network ও representative production latency-তে manual UAT বাকি। Synthetic HTTP test UI rendering/audio/device capability-এর বিকল্প নয়।
- Browser-based assessment সম্পূর্ণ cheating-proof নয়: numbers দেখে browser-capable ব্যবহারকারী sum করতে পারেন। Server answer keys গোপন রাখে এবং timing/scoring/progression যাচাই করে; secure proctoring দাবি করা হচ্ছে না।
- V1 staff/student history query institute/group scoped, indexed; বড় production dataset-এর load/scale test হয়নি। Adaptive speed, AI, leaderboard, competition এবং live classroom sync এই release-এর scope নয়।

## Client requirement checklist

- Completed: question creation/editing, draft/publish/preview, arithmetic validation, default/override fractional timing।
- Completed: sequential playback, question beep, two answer policies, Teacher presentation controls।
- Completed: individual/group assignment, availability, attempt limits, immutable snapshots ও history।
- Completed: Student numeric/negative answers, server locking/scoring, result storage, interruption ও duplicate protection।
- Completed: independent Flash levels/rules/progress/history, optional teacher approval, atomic/idempotent promotion।
- Completed: institute/group/student scope, disabled-account checks, permission overrides, feature flag ও minimal existing integration।
- Completed and locally verified: authenticated production-mode HTTP acceptance, 49/49 checks।
- NOT RUN: বাস্তব mobile/browser visual UAT, remote Linux CI/staging deployment verification।

## ২৩ নভেম্বর ২০২৬ — Save Flash level button audit ও fix

Confirmed root cause: shared `components/ui/button.tsx` default হিসেবে `type="button"` দেয়। Flash level ও assignment form-এর buttons-এ explicit `type="submit"` ছিল না। Valid form পূরণ করে actual button click করেও server action call count **0** হয়েছে—দুটি failing regression দিয়ে reproduce করা হয়েছে। Backend persistence failure নয়; form submission শুরুই হচ্ছিল না। আগের HTTP tests সরাসরি server action ডাকত, তাই এই click-path gap ধরা পড়েনি।

Fix: `components/flash-anzan/flash-workspace-controls.tsx`-এ দুই form button explicit submit; shared Button-এর global default অপরিবর্তিত। Pending spinner, Creating/Saving label, disabled fields/button, `aria-busy`, visible validation feedback, distinct success/error banner ও existing Sonner toast যোগ হয়েছে। Existing synchronous duplicate-click lock বজায় আছে। Failed request-এ entered values থাকে; success-এ workspace refresh হয়।

নতুন regression: `components/flash-anzan/flash-workspace-controls.test.ts`। Actual native button click, correct payload, pending spinner/lock, repeated submit, success, edit, missing/invalid input, server rejection এবং network retry covered।

Verification: **9টি নতুন UI tests-সহ 48 focused tests PASS**; TypeScript, focused ESLint ও production build PASS। Fresh isolated synthetic PostgreSQL database দিয়ে **49/49 production-mode HTTP checks PASS**, level creation ও subsequent assignment/progression-সহ। Test lab source fingerprint অপরিবর্তিত। এই UI fix-এর জন্য schema, migration, `.env`, production data বা deployment পরিবর্তন হয়নি।

দ্রুত manual retest: Teacher/Admin workspace reload → নাম ও unused Order দিয়ে Save Flash level → pending spinner/label → created-success banner/toast ও নতুন level তালিকায়। একই Order আবার দিলে স্পষ্ট duplicate-order error; খালি required field-এ validation feedback দেখা উচিত।

## ২৩ নভেম্বর ২০২৬ — Presentation phase UI enhancement

Teacher presentation ও Student playback একই presentation-only `flash-stage.tsx` ব্যবহার করছে। Ready/Countdown নীল, Number Display গভীর indigo, Answer Writing amber, Transition purple, Next Question cue teal, Answer Reveal সবুজ এবং Completion emerald। Teal cue বিদ্যমান question gap-এর মধ্যেই দেখায়; নতুন phase বা সময় যোগ হয়নি। শেষ প্রশ্নের পরে ভুল “Next question” cue থাকে না। Student-এর correct answer শুধু আগের নিয়মে server থেকে পাওয়া গেলে প্রকাশিত হয়।

প্রতিটি phase-এর light/dark palette, icon ও text label আছে। সংখ্যা বড় ও কেন্দ্রে; indigo number tile-এর contrast অন্তত 7:1। Text/hint/badge contrast অন্তত 4.5:1 এবং phase transition-এর intermediate colors-ও automated check-এ যাচাই হয়েছে। Subtle color/position transition আছে, per-number opacity flashing নেই; reduced-motion ও forced-colors preference মানা হয়।

পরিবর্তিত UI files: `flash-presentation.tsx`, `flash-student-player.tsx`, `flash.css`; নতুন shared `flash-stage.tsx`। Tests: `flash-player.test.ts` ও নতুন `flash-phase-theme.test.ts`। Teacher-এর timing hooks/start/pause এবং Student-এর timing hooks/callbacks staged baseline-এর সঙ্গে AST token comparison-এ অপরিবর্তিত। Scoring, clock, APIs, database, permissions ও business rules পরিবর্তন হয়নি।

Focused verification: **68/68 tests PASS**, TypeScript ও focused ESLint PASS। Synthetic configuration-সহ isolated source copy-তে production build PASS; `.env` বা production database ব্যবহার হয়নি। Windows-এ existing Linux Sharp trace check skip হয়েছে; temporary nested build copy-এর multiple-lockfile warning ছিল। Browser automation host অনুপস্থিত থাকায় visual/browser QA হয়নি। Manual UAT: light/dark-এ Teacher Start → Countdown → Number → Writing → Gap/Reveal → Next → Complete; Pause/Resume, Replay, Sound, Fullscreen এবং Show/Hide final answers যাচাই করুন। Student playback-এও একই ধাপ ও existing answer-lock/result behavior যাচাই করুন।
