# SwiftMath Student V6 — Personal Experience

**তারিখ** ১০ ডিসেম্বর ২০২৬, ঢাকা  
**Baseline** `main`, `c350254`  
**Scope** `/student/notifications`, `/student/help/install` এবং Student-এর `/account`

## Source audit

- Inbox-এর server query, pagination, student-specific type allowlist, ownership এবং institute scope আছে। Read actions existing notification service ব্যবহার করে। Student Inbox-এ সাতটি অনুমোদিত type আছে। এই কাজের জন্য Homework reminder বা achievement notification চালু করার backend event নেই।
- Install guide browser-এর `beforeinstallprompt`, `appinstalled`, standalone এবং manual instructions ব্যবহার করে। পুরোনো install marker prompt suppression-এর কাজে ব্যবহৃত হয়। সেটি দিয়েই বর্তমান install নিশ্চিত ধরে নিলে ভুল feedback আসতে পারে।
- `/account` চারটি role শেয়ার করে। Theme ও sound এই browser-এ সংরক্ষিত হয়। Notification preferences ও password পরিবর্তন existing signed-in server action দিয়ে হয়। Push subscription-এর permission ও service worker lifecycle আলাদা।

## Visual audit ও direction

- **Inbox।** Baseline-এ unread summary, filter form এবং list আলাদা surface-এ ছিল। ৩৯০ পিক্সেলের দুটি study-তে কমপ্যাক্ট summary-সহ timeline এবং আলাদা notification tiles তুলনা করা হয়েছে। Timeline বেছে নেওয়ায় দীর্ঘ message পড়ার মতো প্রস্থ এবং mark-read-এর নির্দিষ্ট জায়গা পাওয়া যায়।
- **Get the app।** Baseline-এর একসঙ্গে দেখানো instructions-এর বদলে device preview-সহ একটি করে ধাপ এবং stacked steps তুলনা করা হয়েছে। প্রথমটির device selector, Previous/Next ও progress ছোট viewport-এ কম জায়গা নেয়।
- **Account।** Baseline-এর সমান গুরুত্বের settings cards-এর বদলে profile banner-সহ flat settings groups ও stacked cards তুলনা করা হয়েছে। Profile, theme preview, Security এবং Notifications আলাদা hierarchy-তে রাখা হয়েছে। বিস্তারিত settings disclosure-এ খোলে।
- প্রতিটি study ৩৯০ পিক্সেলে Light ও Dark mode-এ আছে। Study-গুলো baseline DOM-এর CSS composition দিয়ে তৈরি, আর interaction-এর প্রমাণ production components-এর recordings ও browser tests-এ আছে। [Local comparison gallery](../.data/student-v6-personal/index.html)

## Implementation

- **Notifications।** Unread count, All/Unread, URL-ভিত্তিক type filters, Dhaka time-এ Today/Yesterday/Earlier, pagination, এবং inbox ও filtered ফলের আলাদা empty state। Row-এ সম্পূর্ণ message, destination link, type icon, লেখা দিয়ে Unread এবং button দিয়ে আলাদা mark-read action। Server action resolve করার পর read state refresh হয়। ব্যর্থ হলে feedback আসে এবং unseen notification unread থাকে।
- **Get the app।** Android, iPhone/iPad এবং Desktop-এর illustrated walkthrough, native install CTA কেবল browser prompt পাওয়া গেলে, manual guide এবং troubleshooting। Prompt acceptance, dismissal ও browser-confirmed installation আলাদা। পুরোনো marker থেকে success দেখায় না। Confirmed install-এ app launcher থেকে খোলার নির্দেশনা আছে।
- **Account।** Student profile, Light/Dark/System theme preview, local sound controls, existing push panel, per-type in-app switches, password validation/feedback, install guide এবং confirmed sign-out। Notification switch save ব্যর্থ হলে আগের state থাকে। Password ও notification permission-এর server logic পুনর্ব্যবহার করা হয়েছে।
- **Shared UI।** V6 foundation tokens, CSS transitions, device illustrations, Lucide, native HTML disclosure/progress/radio/switch controls, এবং existing Radix dialog, Next.js links ও Sonner feedback ব্যবহার করা হয়েছে। CSS তিনটি route-এর UI-তে scoped।
- **Browser QA-তে পাওয়া ত্রুটি।** ৩২০ পিক্সেলে Install guide-এর progress element-এর intrinsic width কমিয়ে horizontal overflow সরানো হয়েছে। Mobile shell-এ dock-এর নিচে শেষ action ঢাকা পড়ায় তিন পেজেই নির্দিষ্ট নিচের ফাঁকা জায়গা যোগ হয়েছে। Browser-এ আগে থেকে mute করা থাকলে sound panel server/client-এ শুরুতে আলাদা markup দিয়ে React hydration error দিত। একই server snapshot থেকে hydrate করে পরে browser preference read করার ব্যবস্থা করা হয়েছে।

### Files

- নতুন production components ও CSS: `components/student/v6/student-account.tsx`, `student-account-controls.tsx`, `student-installation.tsx`, `personal.css`। Student account controls V5 path থেকে V6-এ এসেছে।
- Route integration: `app/account/page.tsx`, `app/student/help/install/page.tsx`, `app/student/notifications/page.tsx`।
- Inbox: `components/notifications/notifications-inbox-shell.tsx`, `notification-inbox-filters.tsx`, `notification-list.tsx`, `notification-row.tsx`, `mark-all-read-button.tsx`।
- Account এবং shared UI: `components/account/change-password-form.tsx`, `notification-preferences-panel.tsx`, `notification-sound-panel.tsx`, `components/nav/user-menu.tsx`, `components/pwa/pwa-install-provider.tsx`। Install state-এর unit test `components/pwa/pwa-install-provider.test.ts`।
- Documentation: এই report, `docs/SWIFTMATH_PROGRESS.md` ও `docs/SWIFTMATH_HANDOVER.md`।
- Migration বা নতুন dependency প্রয়োজন হয়নি। Dashboard, assessment, manifest ও service worker-এর source একই আছে। Production database বা deployment ব্যবহার করা হয়নি।

## Visual scoring

এগুলো repository review ও স্থানীয় browser evidence থেকে পাওয়া মূল্যায়ন। Stakeholder বা শিক্ষার্থীদের usability study করা হয়নি। চাওয়া ৯৮/১০০ visual acceptance target এখনও পূরণ হয়েছে বলে দাবি করার প্রমাণ নেই।

| মূল্যায়ন | Max | Inbox আগে → পরে | Install আগে → পরে | Account আগে → পরে |
|---|---:|---:|---:|---:|
| Visual design | 20 | 15 → 18 | 14 → 18 | 14 → 18 |
| Mobile responsiveness | 15 | 12 → 14 | 12 → 14 | 12 → 14 |
| Interaction | 15 | 9 → 13 | 8 → 14 | 10 → 13 |
| Navigation ও usability | 15 | 11 → 13 | 11 → 14 | 11 → 14 |
| Typography ও readability | 10 | 8 → 9 | 8 → 9 | 8 → 9 |
| Emotional design | 5 | 2 → 3 | 2 → 4 | 2 → 3 |
| Performance | 10 | 9 → 8 | 9 → 8 | 9 → 8 |
| Accessibility | 10 | 8 → 9 | 8 → 9 | 8 → 9 |
| **মোট** | **100** | **74 → 87** | **72 → 90** | **74 → 88** |

- **Inbox।** Summary এবং filter একই অংশে আসে। Date headings ও unread text scanning সহজ করে। Action খুঁজে পাওয়ার অভিজ্ঞতা শিক্ষার্থীদের সঙ্গে যাচাই বাকি। [Before](../.data/student-v6-personal/screens/before-inbox-390-light.png) · [After](../.data/student-v6-personal/screens/after-inbox-390-light.png) · [Interaction recording](../.data/student-v6-personal/recordings/notifications.webm)
- **Install।** Platform switch, preview এবং progress static list-এর কাজকে ধাপে ভাগ করে। Native app launch ও real-device guides-এর evidence বাকি। [Before](../.data/student-v6-personal/screens/before-install-390-dark.png) · [After](../.data/student-v6-personal/screens/after-install-390-dark.png) · [Interaction recording](../.data/student-v6-personal/recordings/install.webm)
- **Account।** Profile hierarchy, preview এবং confirmation layout পরিষ্কার করেছে। Native keyboard, assistive technology ও push permission-এর বাস্তব ডিভাইসের প্রমাণ বাকি। [Before](../.data/student-v6-personal/screens/before-account-390-light.png) · [After](../.data/student-v6-personal/screens/after-account-390-light.png) · [Interaction recording](../.data/student-v6-personal/recordings/account.webm)
- সব route-এ CSS transfer বেড়েছে। Local timing-কে production performance ধরে পূর্ণ নম্বর দেওয়া হয়নি। axe-এর ফল accessibility conformance-এর পূর্ণ প্রমাণ নয়।

## Local performance ও bundle

একই Windows host, Chromium, synthetic fixture এবং ৩৯০ পিক্সেল viewport-এ প্রতি route-এ তিনটি warm reload মেপেছি। নিচে median millisecond এবং gzip KiB দেখানো হয়েছে। Bundle হিসাব Next.js route manifest থেকে deduplicate করা chunks-এর। Route-to-route navigation-এ reuse হওয়া cache ও network compression আলাদাভাবে মাপা হয়নি।

| Route | LCP ms আগে → পরে | TTFB ms আগে → পরে | JS KiB আগে → পরে | CSS KiB আগে → পরে |
|---|---:|---:|---:|---:|
| Notifications | 128 → 216 | 25 → 31 | 114.8 → 115.5 | 30.4 → 33.9 |
| Get the app | 76 → 116 | 19 → 21 | 116.4 → 117.4 | 30.4 → 33.9 |
| Account | 108 → 164 | 18 → 19 | 113.9 → 115.2 | 30.4 → 33.9 |

তিন route-এর মাপা warm LCP ২.৫ সেকেন্ডের নিচে। Inbox ও Install CLS ছিল 0। Account CLS প্রায় 0.003। এই run-এ local LCP বেড়েছে, তাই speed improvement দাবি করা হয়নি। Shared personal CSS প্রায় 3.6 KiB gzip যোগ করেছে। Production field LCP, INP এবং device FPS যাচাই হয়নি। [Baseline samples](../.data/student-v6-personal/before.json) · [Final samples](../.data/student-v6-personal/after.json) · [Raw ও gzip bundle](../.data/student-v6-personal/bundle.json)

## Verification

- **PASS — Responsive।** Final production build-এ তিন route, ১২ viewport এবং দুই theme মিলে ৭২টি case-এ horizontal overflow শূন্য। এর মধ্যে ৮৪৪×৩৯০ landscape আছে। Standard viewport matrix-এ JavaScript page error শূন্য। [Viewport evidence](../.data/student-v6-personal/after.json)
- **PASS — Automated accessibility।** তিন route-এর ৩৯০ পিক্সেল Light ও Dark state-এর ছয়টি axe scan-এ কোনো violation পাওয়া যায়নি। Native mobile keyboard ও screen reader যাচাই পৃথক। [axe evidence](../.data/student-v6-personal/after.json)
- **PASS — TypeScript ও build।** Windows-এ production build ও standalone `next typegen` + `tsc --noEmit` সম্পন্ন। Local shadow copy-তে nested lockfile notice আছে। Linux-only Sharp trace gate Windows build-এ configured skip। [Build](../.data/student-v6-personal/verified-build.log) · [TypeScript](../.data/student-v6-personal/typecheck.log)
- **PASS — ESLint ও automated tests।** ESLint-এ ০ error ও ৬টি পূর্ববর্তী warning। Test suite-এ ৬১৪ pass, ১৩০ configured skip, ০ fail। নতুন install unit tests পুরোনো marker এবং prompt acceptance বনাম `appinstalled` আলাদা করে। [Lint](../.data/student-v6-personal/lint-verified.log) · [Vitest](../.data/student-v6-personal/vitest-verified.log)
- **PASS — PWA HTTP smoke।** Local production build-এর manifest, service worker endpoint ও login entry যাচাই হয়েছে। [PWA smoke](../.data/student-v6-personal/pwa-smoke.log)
- **PASS — Keyboard, hydration ও throttling।** Sign-out dialog-এ Enter, focus containment, Escape ও focus return কাজ করেছে। আগের muted preference-এ reload করে hydration error পাওয়া যায়নি। ৩২০ পিক্সেল viewport-এ ১২৫% root text size দিয়েও তিন route-এ overflow নেই। Install guide-এ keyboard ও reduced motion ৪× CPU slowdown এবং ৩০০ ms latency, ১.৫ Mbps download-এর simulated অবস্থায় যাচাই হয়েছে। [Supplemental browser tests](../.data/student-v6-personal/supplemental.json)
- **PASS — ৯টি authenticated Chromium flow, ০ page error।** Inbox-এ exam filter, আলাদা mark-read, ৫০টি notification-এর pagination, দীর্ঘ message, mark-all, filtered empty এবং offline banner। Simulated HTTP 503-এ unread থাকে, পুনরায় সফল হলে isolated PostgreSQL-এ read timestamp লেখা হয়। অন্য Student-এর fixture দেখায়নি বা mark-all দিয়ে বদলায়নি। Android UA ও iOS browser fallback, তিন device guide, simulated accepted/dismissed/appinstalled এবং standalone state যাচাই হয়েছে। Account-এ Light/Dark reload, sound toggle/preview control, failed preference write-এর আগের state এবং সফল save-এর persistence, sign-out cancel, password mismatch/invalid current password/success, session termination এবং নতুন password দিয়ে sign-in পরীক্ষা হয়েছে। Teacher, Admin ও Super Admin আগের Account shell এবং password form পেয়েছেন। [Browser flows](../.data/student-v6-personal/flows-all.json)
- **PASS — Empty ও long content।** আলাদা synthetic Student-এ inbox empty state থেকে Back to learning কাজ করেছে এবং দীর্ঘ name/email ৩২০ পিক্সেলে fit করেছে। [Edge checks](../.data/student-v6-personal/edge-cases.json)
- প্রাথমিক failed runs-এর output রাখা আছে। এতে progress element-এর ৩২০ পিক্সেল overflow, নিচের dock overlap, আগের muted preference-এর hydration error ও test harness-এ service worker block করার ফল আছে। Final functional suite স্বাভাবিক browser service worker সেটআপে চালানো হয়েছে। [Initial matrix](../.data/student-v6-personal/matrix-initial.log) · [Initial flows](../.data/student-v6-personal/flows-initial.log) · [Supplemental before fixes](../.data/student-v6-personal/supplemental-prior.json)

## Remaining limitations

- **যাচাই বাকি।** Physical Android/iOS, TalkBack, VoiceOver, OS install sheet, real push subscription/delivery, device safe-area এবং native keyboard আচরণ। Install success recording-এ browser events simulated।
- **Scope।** Homework reminder এবং achievement notification দেখানোর জন্য পৃথক backend event চালু করা হয়নি। Existing exam ও level notifications দিয়েই Inbox যাচাই হয়েছে। Production data দিয়ে পরীক্ষা করা হয়নি।
- **Evidence।** Screenshots ও WebM স্থানীয় ignored `.data` directory-তে থাকে। Repo clone করলে এই ফাইলগুলো আলাদাভাবে প্রয়োজন হবে। Windows-এর preview server-এ কয়েকটি libvips warning দেখা গেছে, যদিও route-এর HTTP response ও browser checks সম্পন্ন হয়েছে। Linux native runtime এবং production telemetry এই run-এর evidence-এ নেই।
