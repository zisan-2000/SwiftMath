# SwiftMath V7 Institute Admin — বাস্তবায়ন ও যাচাই

১১ ডিসেম্বর ২০২৬, বাংলাদেশ সময়। Branch `main`, implementation চলাকালে HEAD `a59ae39`।

## কী পাওয়া গেছে ও কী বদলেছে

| Workspace | ফল |
| --- | --- |
| Mobile navigation | প্রধান চার গন্তব্য Home, Groups, People ও Curriculum। More থেকে Reports, Activity, Notifications, Flash Anzan, Settings ও Account। People ও Curriculum-এ সংশ্লিষ্ট directory tabs। ডেস্কটপে sidebar। More sheet-এর জন্য Back, Forward ও Escape, এবং মোবাইলে safe-area ও শেষ content-এর জন্য জায়গা। |
| Dashboard, Groups ও People | Institute-scoped overview, coverage ও activity। Group directory search, assignment status, teacher picker। Student/Teacher directory search ও account filters। Student Academic Level এবং Teacher account controls নিজ নিজ permissions অনুসরণ করে। |
| Curriculum | Academic Level ও Practice Sub-level-এর জন্য পৃথক directory। Academic Level create/edit-এর confirmation form refresh-এর পরও toast-এ দেখা যায়। Validation errors form-এ থাকে। Practice Sub-level-এর archive filter ও settings। Question Bank-এ search, status filter, add/import এবং archived view। |
| Activity | All time, ৭/৩০/৬০/১৮০ দিনের preset এবং custom range। From ও Through দিন দুটোই বাংলাদেশ সময় অনুযায়ী অন্তর্ভুক্ত। Event filter pagination-এ থাকে। Direct URL-এ `activity:view` প্রয়োগ হয়। |
| Reports | বর্তমান Group/Individual, sections, date range, summary ও date-wise flow আছে। Admin filter layout mobile-এ সংকুচিত হতে পারে। CSV ও print একই generated report ব্যবহার করে। |
| Settings ও Notifications | Branding, Curriculum এবং Install/Share-এ সরাসরি যাওয়া যায়। Branding save-এর confirmation global toast-এ দেখা যায়। Curriculum version ও alert settings আলাদা পাওয়া যায়। Existing permission deny হলে সংশ্লিষ্ট edit controls লুকানো থাকে। |
| Flash Anzan | Question library, Assignments ও Flash levels-এ jump links, খোলার পরে assignment ও নতুন level-এর form, এবং বাংলাদেশ সময়ের result timestamps। Existing Studio ও Presentation entry points ব্যবহার করে। |
| PWA privacy | Admin HTML ও RSC request network-only। Updated service worker activate হলে পুরোনো same-origin Admin/Teacher cache entries সরায়। অ্যাপ offline হলে private workspace-এর বদলে offline fallback দেখতে পাবে। |

## নিশ্চিত Question Bank bug

আগের Phase 03 build-এ একটি synthetic draft প্রশ্নের prompt `601 + 11` থেকে `602 + 12` এবং উত্তর `612` থেকে `614` করে save করা হয়। Action success-এর পরে PostgreSQL readback-এ নতুন prompt ও উত্তর ছিল। একই পাতার তালিকায় পুরোনো prompt ছিল। Reload করলে নতুন prompt দেখা যায়। [Baseline evidence](../.data/admin-v7-phase04/before.json)

`LevelQuestionsList` আগের server snapshot থেকে client state initialize করছিল। তার render key-তে prompt বা answer পরিবর্তন ধরা পড়ছিল না। নতুন form server-এর প্রশ্ন তালিকাকে source হিসেবে নেয়। Reorder-এর জন্য optimistic render থাকে এবং filter চলাকালে reorder বন্ধ। এতে save-এর পর search/selection বজায় রেখে server snapshot দেখা যায়। [Question list](../components/admin/level-questions-list.tsx) · [Question Bank route](../app/admin/levels/%5BlevelId%5D/questions/page.tsx)

## পড়ার জন্য প্রধান ফাইল

- [Admin shell](../components/app-shell.tsx), [mobile dock](../components/admin/admin-mobile-nav.tsx) ও [workspace CSS](../components/admin/admin-workspace.css)
- [People navigation](../components/admin/people-section-nav.tsx), [Curriculum navigation](../components/admin/curriculum-section-nav.tsx), [Academic Level editor](../components/admin/academic-level-editor.tsx)
- [Activity route](../app/admin/activity/page.tsx), [activity query](../server/audit-log.ts), [date parsing tests](../lib/audit-log.test.ts)
- [Reports](../components/reports/report-builder-page.tsx), [Settings](../app/admin/settings/page.tsx), [Notifications](../components/notifications/notifications-inbox-shell.tsx), [Flash](../components/flash-anzan/flash-pages.tsx)
- [PWA runtime cache policy](../lib/pwa-runtime-caching.ts) ও [service worker](../app/sw.ts)

## যাচাই

- Browser matrix-এ ২৪ route-এ ৪ viewport ও ২ theme মিলিয়ে ১৯২টি case। ৩৯০ px-এ ৪৮টি axe WCAG scan-এ violation পাওয়া যায়নি। More sheet-এর Back/Forward/Escape, desktop resize ও keyboard viewport shrink স্থানীয় Chromium-এ যাচাই। [Final matrix](../.data/admin-v7-release/browser.json) · [Final ৮টি workflow](../.data/admin-v7-release/browser-Mobile-dock.json)
- Curriculum browser regression ৮/৮ পাস। Question edit, reorder, publish এবং CSV import-এর visible list ও DB readback; Academic Level duplicate validation, create এবং inactive update; Practice Sub-level create, archive ও restore। [Curriculum evidence](../.data/admin-v7-phase04/after.json)
- Reports-এর ১২/১২ isolated PostgreSQL case পাস। Integration test source fixture-এর read-only fingerprint অপরিবর্তিত। Browser থেকে CSV download, print action ও Chromium-generated PDF এবং stale filter থাকলে export disabled যাচাই। [PDF sample](../.data/admin-v7-release/sample-report.pdf)
- Activity-এর Dhaka midnight boundary, event type ও reversed date handling। Admin permission deny-এ direct route, More link ও Settings controls যাচাই। Notification open-এর পরে read status PostgreSQL-এ পরীক্ষা করা হয়েছে। [Notification evidence](../.data/admin-v7-release/browser-Admin-alerts.json)
- Service worker-এর scope-এ authenticated Admin HTML/RSC cache-এ যায়নি। Session clear করার পরে Admin route offline fallback দেখায়। অনলাইনে signed-out ও Teacher account role boundary যাচাই। Local PWA installability check পাস।
- Earlier workspace regression পুনরায় পাস করেছে। Dashboard ৬/৬, Groups ৭/৭, People ৮/৮। এতে PostgreSQL counts, দুই Teacher assignment, stale concurrent save, Student Academic placement, existing Practice Sub-level readback ও synthetic Teacher account recovery অন্তর্ভুক্ত। [Dashboard](../.data/admin-v7-release/phase01/after.json) · [Groups](../.data/admin-v7-release/phase02/after.json) · [People](../.data/admin-v7-release/phase03/after.json)
- Flash Anzan-এর ৪৭/৪৭ isolated PostgreSQL integration test পাস। Source fixture fingerprint অপরিবর্তিত। Authenticated Admin একটি synthetic Flash level save করে confirmation পেয়েছেন এবং PostgreSQL-এ একটি row যাচাই হয়েছে। Studio link খোলে। Branding submit-এর সফল confirmation-ও পাওয়া গেছে। [Flash PostgreSQL](../.data/admin-v7-release/flash-postgres.log)
- Final Windows production build ও build-এর TypeScript check পাস। ESLint-এ ০ error ও ৬টি পূর্ববর্তী warning। Automated suite-এ ৬৫৭ passed, ০ failed, ১৩০ configured skip। [Build](../.data/admin-v7-release/build.log) · [Tests](../.data/admin-v7-release/tests.log)
- প্রথম browser runs সংরক্ষিত। Filter submit-এর assert যথাসময়ে URL update-এর অপেক্ষা করত না। Contrast recheck-এ actual system color scheme ও settled page ব্যবহার করা হয়েছে। Notification recheck visible accessible link দিয়ে route ও DB readback যাচাই করে। [প্রথম run](../.data/admin-v7-release/browser-initial.json) · [প্রথম পূর্ণ workflow run](../.data/admin-v7-release/browser-workflows-initial.json) · [চূড়ান্ত workflow recheck](../.data/admin-v7-release/browser-Mobile-dock.json)

## Release follow-up

- বাস্তব Android Chrome/PWA এবং iOS Safari/PWA-তে dock safe-area, keyboard, system Back, native install, notification permissions ও print/share যাচাই প্রয়োজন। এই প্রতিবেদনের mobile browser evidence Chromium viewport simulation।
- Linux Vercel runtime, Neon ও private Blob staging, external push delivery এবং stakeholder visual approval বাকি। Windows local server-এ package-root, pg deprecation ও libvips diagnostics দেখা গেছে। Linux native trace check Windows build-এ skip হয়েছে।
- এই ধাপে schema migration প্রয়োজন হয়নি। স্থানীয় synthetic PostgreSQL ও test account ব্যবহার করা হয়েছে। Production data, deployment configuration, commit এবং push স্পর্শ করা হয়নি।
