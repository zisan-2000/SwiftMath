# SwiftMath Student Portal V3 — Stability audit

V3-এর UI রেখে Scheduled Exam start, Practice/Exam submission recovery, mobile navigation, Student Account এবং date display ঠিক করা হয়েছে। Local Chromium এবং আলাদা loopback PostgreSQL-এ synthetic শিক্ষার্থী দিয়ে যাচাই হয়েছে। Production database, Blob store, `.env` এবং deployment ব্যবহার করা হয়নি। কোনো schema migration প্রয়োজন হয়নি।

## শুরুর অবস্থা ও সিদ্ধান্ত

V3-এর সংরক্ষিত baseline-এ Start Exam session তৈরি করেও dashboard-এ ফিরছিল। Source audit-এ পাওয়া যায় Next.js `redirect()` exception একই action-এর generic `catch` ধরে ফেলছিল। Practice runner-এ শুধু React state-এ answers ছিল এবং failed request-এর পর submit guard release হতো না। Grading transaction-এ status পড়ার আগে row lock ছিল না। একই session-এর দুটি request-ই `IN_PROGRESS` পড়ে grade করতে পারত।

Flash Anzan-এর জন্য drawer entry ছিল, mobile dock entry ছিল না। Shared Account route Student theme wrapper ব্যবহার করছিল না। কিছু Student date browser বা server-local time ব্যবহার করছিল, যেখানে Homework/Flash আগে থেকেই Dhaka time দেখাত। SW rule শুধু Homework ও Flash-কে আলাদাভাবে bypass করছিল, ফলে বাকি Student এবং Account responses default cache rules-এর আওতায় পড়তে পারত। Exam notification-এর deep link-এ `#pending-exam` ছিল, কিন্তু dashboard-এ matching target ছিল না। Homework production smoke পুরোনো subtitle খুঁজত, তাই HTTP 200 page-ও reject করত।

## Issue resolution

| Issue | Priority | Root Cause | Solution | Test Evidence | Status |
|---|---|---|---|---|---|
| Scheduled Exam শুরু | P0 | Success redirect generic catch-এ ধরা পড়ত, একই exam-এর দুই start race করতে পারত | Successful navigation catch-এর বাইরে, pending button, unique constraint race-এ একই session ফেরত | Redirect regression এবং দুই browser tab-এ এক DB session, Resume ও submit | FIXED & VERIFIED |
| Practice/Exam answer loss | P0 | Answers শুধু component state-এ ছিল | Tab storage-এ institute, user ও session অনুযায়ী draft, stale draft cleanup, terminal result ও logout-এ clear | Review এবং timed Exam reload, signed answer restoration ও scope tests | FIXED & VERIFIED |
| Failed বা duplicate submission | P0 | Rejected action lock ধরে রাখত, concurrent grading serialize হতো না | Failure-এ retry, lost response-এ status-only check, transaction-এর শুরুতে scoped row lock | Practice POST interruption-এ recovery। Conflicting PostgreSQL submits-এ এক saved result | FIXED & VERIFIED |
| Mobile dock | P1 | Flash drawer-এর মধ্যে ছিল | Existing flag ও permission থেকে optional Flash item, ৪ বা ৫ column | 320px, denied access, Global Ranking active state, focus player chrome | FIXED & VERIFIED |
| Student Account | P1 | Generic shell ব্যবহার হতো | Student role-এ V3 shell, অন্য role-এ existing shell | Password change ও new-password login, preference persist, Teacher/Admin/Super Admin rendering | FIXED & VERIFIED |
| Deadline ও history | P1 | Mixed timezone display | Common Dhaka formatter for Exam, Homework, Flash, practice history ও Student notifications | Midnight regression in two host timezones, dashboard ও notification একই format | FIXED & VERIFIED |
| Portal offline cache | P1 | Student/Account-এর জন্য complete network-only matching ছিল না | Same-origin Student/Account documents ও RSC network-only | Production Chromium-এ cache inspection, offline fallback, reconnect ও logout | FIXED & VERIFIED |
| Exam alert anchor | P2 | Notification target DOM-এ অনুপস্থিত | Dashboard next-action section-এ target anchor | Rendered Student dashboard | FIXED & VERIFIED |
| Homework smoke false failure | P2 | Test পুরোনো subtitle-এর সঙ্গে বাঁধা ছিল | স্থায়ী Homework markup দিয়ে route success যাচাই | Windows production comparison ৫৬/৫৬ | FIXED & VERIFIED |
| Physical devices ও native accessibility | P1 | Local lab-এ প্রকৃত device ও assistive tech নেই | Browser emulation ও checks সম্পন্ন। Real-device gate আলাদা | Physical check চালানো হয়নি | NOT VERIFIED |

## আচরণ ও সুরক্ষা

- Learner-এর লেখা উত্তর এই tab-এ থাকে। Refresh-এ একই institute/user/session এবং current question ID পেলে restore হয়। অন্য session-এর answers দেখানো হয় না। Inactive draft এক দিনের বেশি পুরোনো হলে পরের restore-এর সময় মুছে যায়। Storage বন্ধ থাকলে actionable warning আসে। Local drafts database-এ sync হয় না।
- Server receipt এবং original `expiresAt` official grading নির্ধারণ করে। Score, grace window, pass criteria, exam eligibility এবং level-up logic আগের মতোই। Reload নতুন deadline তৈরি করে না। Active session payload-এ correct answer যায় না। Signed input-এর জন্য numeric keyboard hint এবং আলাদা ± button আছে। Enter পরের input-এ যায়। Keyboard viewport ছোট হলে focused field সরিয়ে দৃশ্যমান রাখার ব্যবস্থা আছে।
- Notification text তৈরি হওয়ার সময় Dhaka timezone ব্যবহার হয়। আগের persisted notification body পুনর্লিখন হয়নি। Schema-তে institute timezone field নেই। Ranking period calculations পরিবর্তিত হয়নি এবং Class Performance calendar date UTC date-only হিসেবেই render হয়।
- Service worker-এর নতুন rule সক্রিয় হলে private Student/Account navigation cache থেকে serve হয় না। আগের service worker ব্যবহার করা installed browsers-এ normal update path দিয়ে নতুন worker সক্রিয় করতে হবে।

## Verification

- Production build ও TypeScript pass। ESLint-এ কোনো error নেই, ৬টি pre-existing warning আছে। Vitest default suite-এ ৫৬৯ pass ও ১২২ opt-in skip। প্রাসঙ্গিক database suites আলাদা PostgreSQL-এ চালানো হয়েছে।
- Isolated PostgreSQL: Practice ৩/৩, Homework uploads ৩১/৩১ এবং Flash Anzan ৩৯/৩৯। Practice DB tests differing payload-এর concurrent grading, institute scope এবং server expiry পরীক্ষা করে। Flash production HTTP ৪৯/৪৯।
- Homework production smoke-এর **Windows comparison** ৫৬/৫৬। Synthetic private Blob mock, validated images ও simulated Sharp initialization failure ব্যবহৃত হয়েছে। Linux x64 trace/runtime prerequisite এই Windows lab-এ যাচাই হয়নি। Retake, timer, JPEG/HEIC ও photo access checks window comparison-এর evidence-তে আছে।
- Local production `npm run check:pwa` pass। Headless Chromium service worker controlled ছিল। Student/Account entries Cache Storage-এ পাওয়া যায়নি। Offline fallback, reconnect, notification preference persistence, logout, draft cleanup এবং auth redirect pass।
- ১১ route × ৯ width × ২ theme = ১৯৮টি responsive check। Width ছিল 320, 375, 390, 430, 768, 1024, 1280, 1440 ও 1920px। কোনো document-level overflow বা page exception ধরা পড়েনি। 390px-এ light/dark মিলিয়ে ২২টি axe scan-এ automated violation নেই। এটি পূর্ণ WCAG 2.2 AA certification নয়।

### Screenshots ও test evidence

- [এই phase-এর আগের V3 Student screenshots](../.data/student-portal-v3/final/)
- [আগের Account, 390px](../.data/student-portal-stability/before/11-account-light-390.png) ও [নতুন Account, 390px](../.data/student-portal-stability/final/11-account-light-390.png)
- [১১ route-এর নতুন light/dark screenshots](../.data/student-portal-stability/final/) ও [responsive/axe results](../.data/student-portal-stability/final.json)
- [Exam resume](../.data/student-portal-stability/screenshots/exam-resume-390.png), [network retry](../.data/student-portal-stability/screenshots/retry-after-network-error.png), [PWA offline](../.data/student-portal-stability/screenshots/pwa-offline-390.png)
- [Browser workflows](../.data/student-portal-stability/functional.json), [Account ও timeout](../.data/student-portal-stability/extra.json), [permission deny rerun](../.data/student-portal-stability/extra-retry.json), [PWA evidence](../.data/student-portal-stability/pwa.json)

## Changed files ও regression tests

- Exam: `app/student/actions.ts`, `app/student/page.tsx`, `components/student/start-exam-button.tsx`, `server/scheduled-exam.ts`। Regression: `app/student/actions.test.ts`।
- Practice: `app/student/practice/actions.ts`, `app/student/practice/[sessionId]/page.tsx`, `components/student/practice-runner.tsx`, `components/student/clear-practice-draft.tsx`, `components/nav/user-menu.tsx`, `lib/student-practice-draft.ts`, `server/practice.ts`, `server/student-page.ts`। Regression: `lib/student-practice-draft.test.ts`, `server/student-practice.integration.test.ts`, isolated runner allowlist।
- Navigation/Account: `app/account/layout.tsx`, `components/account/account-page-shell.tsx`, `components/app-shell.tsx`, `components/student/student-bottom-nav.tsx`, `components/student/student-portal.css`, `components/dashboard/student-dashboard.tsx`।
- Date: `app/student/practice/page.tsx`, `lib/dhaka-date-time.ts`, `lib/homework-schedule.ts`, `lib/notifications.ts`, `components/notifications/notification-list.tsx`, `components/notifications/notification-row.tsx`। Regression: `lib/dhaka-date-time.test.ts`।
- PWA: `lib/pwa-runtime-caching.ts` এবং তার tests। Homework smoke: `scripts/test-homework-sharp.mjs`।

## V4-এর আগে বাকি যাচাই

Android Chrome, Samsung Internet, iOS Safari, native keyboard ও camera permission, physical tablet, installed PWA update lifecycle, native push delivery, VoiceOver/TalkBack এবং Linux x64 production trace **NOT VERIFIED**। Local browser checks ও simulated image pipeline এগুলোর বিকল্প নয়। V4 শুরু করার আগে real-device matrix, installed-worker upgrade এবং Linux production smoke চালাতে হবে। এই stability phase deploy বা push করা হয়নি।
