# SwiftMath V4 · Phase 01 App Shell

Phase 01-এর পরীক্ষায় ধরা Scheduled Exam Results navigation সমস্যার investigation, fix এবং পুনঃপরীক্ষা আলাদা রিপোর্টে আছে। [Phase 01.1 Exam Result Fix](STUDENT_V4_PHASE_01_1_EXAM_RESULT_FIX_BN.md)

## সারাংশ

Mathematics Atelier-এর Student shell এখন `/student` এবং Student-এর `/account`-এ ব্যবহৃত হয়। Sidebar, header, mobile dock, drawer, notification preview এবং profile menu এই পর্যায়ে বদলেছে। Dashboard ও অন্যান্য পেজের content, access rules, database এবং assessment logic আগের মতো চলছে।

## বিদ্যমান shell ও নতুন composition

V3 একই authenticated shell থেকে Student এবং staff-এর sidebar ও header তৈরি করত। Student-এর dock permission অনুযায়ী চার বা পাঁচ destination দেখাত। Account Student-specific theme ব্যবহার করত, আর active Practice, Exam ও Flash-এর আলাদা focus shell ছিল। V3 desktop sidebar-এ Flash আগে আসত এবং Account নিচে আলাদা link ছিল। Mobile header, drawer ও sidebar-এ পেজের context তুলনামূলকভাবে কম স্পষ্ট ছিল।

- **Desktop** · Home, Practice, Flash Anzan ও Homework এখন Learn-এ। Ranking-এর জন্য Achievements আছে। Notifications, Get the app ও Account একসঙ্গে Personal-এ। Institute logo, নাম ও product caption-এর নিচে abacus detail, আর active route-এ contrast-safe indicator। Pending exam ও unread count বিদ্যমান notification state থেকে আসে।
- **Header** · ছোট sticky control area এবং desktop-এ route context। Mobile-এ institute name দুই লাইন পর্যন্ত থাকে। Drawer-এ পূর্ণ নাম দেখা যায়। Theme, bell এবং profile-এর জন্য স্থির জায়গা থাকায় badge update-এ পাশের controls সরে যায় না।
- **Mobile** · Dock-এ সমান চার বা পাঁচ track, nested route matching, safe-area padding ও 44 px targets। VisualViewport ছোট হলে focused editable field-এর সময় dock লুকায়। Drawer Radix focus management, Escape, scroll lock, route close ও Sign out ব্যবহার করে।
- **Notifications** · Existing provider, poll interval, exam badge, recent links ও read action পুনর্ব্যবহার করা হয়েছে। Preview-তে unread emphasis, Dhaka timestamp, recent elapsed time এবং loading, empty ও retry states আছে। Notification inbox-এর content আগের মতো আছে।
- **Profile** · Logged-in Student-এর আসল নাম এবং initials। Account, theme, app install ও Sign out যোগসূত্র একই menu-তে। Sign out আগের মতো tab-এর practice drafts clear করে।
- **Focus mode** · Practice, scheduled exam ও Flash-এর shared bar-এ V4 surface, institute mark ও focus treatment। Exit link, timer offsets ও live player logic-এর বিদ্যমান structure ব্যবহার করা হয়েছে।
- **Institute theme** · Existing institute provider থেকে brand colour নিয়ে একই Atelier action mapping ব্যবহৃত হয়েছে। White, lime, yellow, navy, red ও purple দিয়ে পরীক্ষা করা হয়েছে। Long Bengali names, missing logo এবং wide/tall SVG synthetic logos ব্যবহার করা হয়েছে।

## লোকাল preview

Repository থেকে `npm run dev` চালান।

- [Student home](http://localhost:3000/student) · Student হিসেবে sign in করে sidebar, bell ও profile খুলুন।
- [Student Account](http://localhost:3000/account) · phone width-এ drawer এবং form focus পরীক্ষা করুন।
- [Global Ranking](http://localhost:3000/student/ranking/global) · dock বা sidebar-এ Ranking active দেখুন।
- [V4 Workbench](http://localhost:3000/dev/design-system/student-v4) · development-এ Atelier foundations এবং Navigation specimens খুলুন।

[Before এবং after screenshot gallery](../.data/student-v4-phase1/index.html) · [Desktop shell](../.data/student-v4-phase1/after-shell/dashboard-light-1440.png) · [Mobile shell](../.data/student-v4-phase1/after-shell/dashboard-light-390.png) · [Mobile drawer](../.data/student-v4-phase1/after-shell/drawer-dark-390.png)

## পরিবর্তিত ফাইল

- `components/app-shell.tsx` Student-specific navigation branch, shared Provider এবং existing page slots।
- `components/student/v4/student-navigation.tsx`, `student-header.tsx`, `student-shell.css` group, live controls, previews ও responsive styling।
- `components/student/student-bottom-nav.tsx`, `student-portal.css`, `practice-focus-shell.tsx` dock, scoped chrome styling ও shared focus bar।
- `components/student/v4/foundations/tokens.css`, `foundations.css`, `showcase/workbench.tsx` একই token set থেকে production shell এবং development Workbench চালানোর জন্য।
- `components/nav/nav-config.ts`, `brand.tsx`, `notification-sync-provider.tsx`, `user-menu.tsx` existing route config, menu navigation, refresh ফল ও sign-out reuse।
- `components/notifications/notification-row.tsx`, `lib/dhaka-date-time.ts`, `lib/dhaka-date-time.test.ts` Student preview format ও regression test।
- `components/ui/sheet.tsx`, `dropdown-menu.tsx` optional portal container। Student overlays institute theme inherit করে। Staff calls default container ব্যবহার করে।

## যাচাই ও সীমা

সব browser test loopback app এবং dedicated synthetic PostgreSQL fixtures ব্যবহার করেছে। ৩২০, ৩৭৫, ৩৯০, ৪৩০, ৭৬৮, ১০২৪, ১২৮০, ১৪৪০ ও ১৯২০ px viewport-এ light এবং dark পরীক্ষা হয়েছে। Browser logs এবং local capture artifact গ্যালারির সহায়ক evidence।

- **Route audit** · ১১/১১ authenticated route HTTP 200। ১৯৮টি width/theme combination-এ document-level overflow পাওয়া যায়নি। ৩৯০ px-এ ২২টি axe scan-এ violation নেই। Practice route V4-এ active fixture এবং Flash route saved result দেখিয়েছে। Active session flows আলাদা পরীক্ষা হয়েছে। [V3 audit](../.data/student-v4-phase1/before.json) · [V4 audit](../.data/student-v4-phase1/after.json)
- **Visual evidence** · ২০১টি browser capture-এ desktop sidebar, header, tablet, four/five-item dock, drawer, bell, profile, Account, focus shells এবং বিভিন্ন institute fixture আছে। গ্যালারির সব image path browser থেকে যাচাই হয়েছে। [Gallery](../.data/student-v4-phase1/index.html)
- **Shell interactions ও accessibility** · ছয়টি scripted browser flow pass। Route scan-এর বাইরে bell, profile, drawer ও brand extremes নিয়ে আরও ২২টি axe scan সম্পন্ন হয়েছে। মোট ৪৪টি final scan-এ violation ০। প্রথম profile scan-এ modal background focus সমস্যা পাওয়া গিয়েছিল। Student profile menu-তে Radix non-modal behavior প্রয়োগ করে পুনরায় পরীক্ষা করা হয়েছে। [Interaction evidence](../.data/student-v4-phase1/interactive.json)
- **Build ও automated suite** · TypeScript এবং production build সফল। ESLint-এ error ০, baseline-এর একই ৬টি warning। Vitest-এ **৫৭০ pass, ০ fail, ১২২ skip**। Relative notification timestamp-এর নতুন test-এ minute/hour threshold এবং Dhaka date fallback যাচাই হয়েছে। [Lint](../.data/student-v4-phase1-lint-final.log) · [Tests](../.data/student-v4-phase1-tests-final.log) · [Build](../.data/student-v4-phase1-build.log)
- **Production boundary** · Guest ও signed-in Student উভয়ের Workbench request HTTP 404। Final build-এ ৭৪৫টি client/server asset যাচাইয়ে Workbench fixture পাওয়া যায়নি। Production build smoke-এ ১১টি Student route আবার HTTP 200 দিয়েছে। [Production verification](../.data/student-v4-phase1/production-verification.json)

## Functional regression

- **Navigation, notification ও theme** · Route links, Global Ranking active state, Flash permission deny ও feature flag off, notification read/deep link, empty/retry এবং polling-এ live badge update পরীক্ষা হয়েছে। Reduced motion-এ preview transition বন্ধ হয়েছে। Student Account-এ theme preference ধরে রাখা হয়েছে। [Shell results](../.data/student-v4-phase1/interactive.json) · [Poll ও flag results](../.data/student-v4-phase1/sync-and-flag.json)
- **Practice ও Flash** · Signed practice draft reload-এর পর ফিরেছে। Failed request-এ retry ও lost-success response-এ reconciliation কাজ করেছে। Active Flash-এর সময় dock নেই, answer lock, ২/২ saved result এবং fullscreen কাজ করেছে। [Practice ও Flash flow](../.data/student-v4-phase1/functional.json)
- **Scheduled exam** · Concurrent Start থেকে একটি attempt তৈরি হয়েছে। Draft ও original deadline resume-এর পর একই ছিল। V3 এবং V4 দুটো build-এই পরীক্ষার ফল ১০০% সহ save হয়েছে। দুটোতেই অন্তত একবার automatic Results view আসেনি, যদিও “Answers submitted” দেখা গেছে। Hard reload-এর পরে saved result ও database score মিলেছে। একই V3 আচরণ দেখা যাওয়ায় এই phase-এ existing result navigation পরিবর্তন করা হয়নি। [V3 exam reproduction](../.data/student-v4-phase1/exam-baseline.json) · [V4 exam reproduction](../.data/student-v4-phase1/exam-final.json)
- **PWA ও staff** · Chromium service worker cache-এ authenticated Student/Account responses পাওয়া যায়নি। Offline fallback, reconnect, saved notification preference ও logout-এ draft clear যাচাই হয়েছে। Teacher, Admin এবং Super Admin Account-এ role-specific shell দেখা গেছে। [PWA flow](../.data/student-v4-phase1/pwa.json) · [Staff role results](../.data/student-v4-phase1/extra-retry.json)

**NOT VERIFIED** · বাস্তব Android/iOS keyboard, physical tablet, installed PWA safe-area/rotation, VoiceOver/TalkBack ও low-end device performance। Chromium viewport resize এবং CSS zoom দিয়ে সাধারণ reflow দেখা হয়েছে। এগুলো physical device verification নয়। Linux Sharp trace check Windows-এ skip হয় এবং shell-এর বাইরের release requirement হিসেবে থাকে।

## Design quality assessment

এগুলো visual review-এর judgement। পাশের evidence নির্দিষ্ট layout ও behavior দেখায়।

| Category | Score | Evidence |
|---|---:|---|
| Visual craftsmanship | 13/15 | Desktop before/after-তে sidebar divider, header baseline এবং active treatment একই grid মেনে চলে। |
| Originality ও mathematical identity | 13/15 | Abacus detail ও narrow leading indicator Atelier-এর সঙ্গে মেলে। Institute logo এবং existing page content-এর visual identity রাখা হয়েছে। |
| Navigation usability | 14/15 | Learn, Achievements, Personal একই ক্রমে sidebar ও drawer-এ। Ranking child route-এর active state এবং Flash gate browser-এ পরীক্ষা হয়েছে। |
| Responsive experience | 13/15 | ৩২০–১৯২০ px-এ reflow এবং four/five-item dock। খুব লম্বা mobile brand name দুই লাইনে সীমিত, drawer-এ পূর্ণ নাম পাওয়া যায়। |
| Typography ও spacing | 9/10 | Title ও header context-এর hierarchy পরিষ্কার। ৩২০ px Bangla brand capture-এ drawer wrapping দেখা যায়। |
| Component consistency | 9/10 | Drawer, profile, bell ও focus exit একই surface এবং focus tokens ব্যবহার করে। |
| Accessibility | 8/10 | Browser axe, keyboard focus ও Escape evidence আছে। Screen reader ও physical touch QA বাকি। |
| Interaction quality | 4/5 | Modal focus management, route selection, retry এবং software-keyboard simulation কাজ করেছে। |
| Performance | 4/5 | CSS motion এবং বিদ্যমান data provider পুনর্ব্যবহার করা হয়েছে। Low-end device trace নেওয়া হয়নি। |
| **Total** | **87/100** | **Visual approval-এর জন্য প্রস্তুত।** |

## Phase 02

পরবর্তী visual review-এ shell-এর label, active state, mobile second-line brand এবং notification preview depth দেখুন। Shell approval-এর পরে Student Dashboard content redesign শুরু করা যাবে। পরের ধাপে real assignment, pending exam ও next practice-এর hierarchy নিয়ে কাজ করা উচিত।
