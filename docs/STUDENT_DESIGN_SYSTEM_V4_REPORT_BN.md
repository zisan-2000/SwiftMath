# SwiftMath Student Portal V4 · বাস্তবায়ন রিপোর্ট

V4-এর জন্য পৃথক development workbench, তিনটি design prototype এবং প্রস্তাবিত **Mathematics Atelier** তৈরি হয়েছে। বর্তমান Student Portal V3 থেকে ১১টি রুটের authenticated browser captures নেওয়া হয়েছে। এই পর্যায়ের deliverable হলো design system এবং stakeholder review। V3 page migration পরের পর্যায়ের কাজ।

## কোন direction কেন

- **A · Premium Learning Studio** বড় editorial headline, অসমান দুই কলাম ও সাপ্তাহিক practice journal। চোখ সহজে প্রধান কাজে যায়। ছোট পর্দায় journal দেখতে বেশি scroll লাগে।
- **B · Gamified Learning World** selectable learning trail, দৃশ্যমান checkpoint ও earned badge। পরের skill বোঝানো সহজ। পূর্ণ trail ছোট পর্দায় বেশি জায়গা নেয় এবং বাস্তব progression data চায়।
- **C · Modern Mathematics Studio** signed number, geometric grid ও mono heading। গণিতের নিজস্ব পরিচয় সবচেয়ে স্পষ্ট। বড় mono heading ছোট স্ক্রিনে আগে wrap করে।
- **প্রস্তাবিত · Mathematics Atelier** A-এর action hierarchy, C-এর abacus ও number treatment, আর B-এর path ও earned milestone। Dashboard দ্রুত পরের কাজ দেখায়। Practice workspace প্রশ্ন, উত্তর ও সময়ের জন্য আলাদা থাকে।

একই নমুনা প্রশ্ন দিয়ে চারটি direction পরীক্ষা করা হয়েছে। Visual rubric-এ স্কোর A 84, B 81, C 87 ও Atelier 90। স্কোরগুলো screenshot-ভিত্তিক তুলনামূলক মূল্যায়ন। [Research, audit ও পূর্ণ rubric](STUDENT_DESIGN_SYSTEM_V4.md)

## Workbench-এ যা দেখা যাবে

- **Foundations** light/dark semantic tokens, ছয়টি extreme institute palette, typography scale, spacing, icon এবং task-specific SVG।
- **Core** button ও icon button, text এবং numeric field, textarea, select, checkbox, radio, switch, section tabs, badge, avatar, tooltip, dialog, bottom sheet, menu, toast, alert, skeleton, divider, pagination, bar ও ring progress।
- **Learning** selectable path ও locked state, practice modes, daily summary, calendar, activity chart এবং earned/locked achievements।
- **Practice ও exam** signed expression, question navigator, ± control, keypad, answered count, mock countdown, readiness, accuracy, answer review এবং recovery।
- **Flash Anzan** signed-number stage, countdown, answer, result, playback interruption, sample sound ও fullscreen।
- **Homework** deadline, first/final photo stepper, progress, retry, confirmation, teacher feedback ও attempt history।
- **Rankings** scope ও period দিয়ে sample standings বদলানো, personal rank, podium, qualifying progress এবং unranked state।
- **Navigation ও states** desktop sidebar, mobile dock/drawer, notification এবং profile views, focus header, reduced motion এবং offline, loading, error, success, locked, expired ও recovery samples। ১২টি page blueprint-এ ভবিষ্যৎ layout-এর composition দেখা যায়।

## ফাইল

- `app/dev/design-system/student-v4/page.dev.tsx` development-only route।
- `next.config.ts` Next-এ development mode-এ `.dev.tsx` page suffix চালু করে।
- `components/student/v4/foundations/model.ts` concept ও palette definitions এবং `foundations.css` scoped theme, type, focus ও motion tokens।
- `components/student/v4/primitives.tsx` typed UI wrappers এবং `illustrations.tsx` original SVG library।
- `components/student/v4/learning.tsx`, `examination.tsx`, `patterns.tsx` sample learning, assessment, Flash, homework, ranking ও navigation surfaces।
- `components/student/v4/showcase/workbench.tsx`, `workbench.css`, `catalog.tsx` workbench shell, controls, states এবং blueprints।
- `docs/STUDENT_DESIGN_SYSTEM_V4.md` design research, route audit ও integration guidance। বর্তমান রিপোর্ট `docs/STUDENT_DESIGN_SYSTEM_V4_REPORT_BN.md`।

## কীভাবে দেখবেন

Repository থেকে `npm run dev` চালিয়ে `http://localhost:3000/dev/design-system/student-v4` খুলুন। Showcase-এ **Concept studies**, তারপর sample-এর **Practice** খুললে চারটি direction-এ একই প্রশ্ন দেখা যাবে। ওপরের controls থেকে theme, institute palette, phone-width preview ও reduced motion বদলানো যায়। Gallery-তে ৬৬টি V3 এবং ৬৬টি V4 browser capture আছে। [লোকাল screenshot gallery](../.data/student-v4/index.html)

## যাচাই

- **V3 browser baseline** ১১টি authenticated route, প্রতিটিতে light/dark ও ৩২০–১৯২০ px-এর নয়টি width। সব route HTTP 200, page-level horizontal overflow ও page exception পাওয়া যায়নি। Audit-এর session ও attempt captures saved-result state দেখায়। [Baseline records](../.data/student-v4/audit/before.json)
- **V4 responsive ও accessibility** ১১৬টি layout check, reportable horizontal overflow ০। ৮০টি axe scan-এ violation ০, যার মধ্যে আটটি signed-answer result-এর দুই-theme পরীক্ষা। Action text-এর মিশ্রণের worst-case contrast light-এ **5.46:1**, dark-এ **8.45:1**। এটি action pair-এর হিসাব। সব text or state-এর manual contrast certificate নয়। [Workbench checks](../.data/student-v4/verification.json) · [Practice এবং contrast evidence](../.data/student-v4/extra-verification.json)
- **UI interactions** dialog keyboard focus ও Escape return, form error ও busy state, mobile preview ও reduced-motion switch, signed answer ও mock timer, Flash result, homework retry ও ranking scope/period মোট পাঁচটি scripted flow। Bottom sheet-এ Tab focus ধরে রাখা, reduced motion-এ animation বন্ধ এবং details expansion আলাদাভাবে পরীক্ষা হয়েছে। চার concept-এর question state এবং ১২টি blueprint আলাদাভাবে capture হয়েছে। [Sheet, motion ও gallery check](../.data/student-v4/motion-gallery-verification.json)
- **TypeScript ও ESLint** TypeScript সফল। ESLint-এ error ০, আগের baseline-এর একই ৬টি warning।
- **Automated tests** চূড়ান্ত run-এ **৫৬৯ pass, ০ fail, ১২২ skip**। Build ও tests একই সময়ে চলার আগের run-এ বিদ্যমান teacher chart test ৫ সেকেন্ডের timeout অতিক্রম করেছিল। Build শেষ হওয়ার পর সম্পূর্ণ test suite আবার pass করেছে। [Final run](../.data/student-v4-tests-retry.log)
- **Production build** Windows-এ isolated build সফল। Repository-এর existing Linux Sharp trace check এই OS-এ skip করেছে। Synthetic Student নিয়ে production build-এ আবার ১১টি V3 route-এ HTTP 200 পাওয়া গেছে। Workbench-এ guest এবং authenticated Student উভয়েই HTTP 404 পেয়েছে। Manifest-এ workbench route নেই এবং scan করা client/server assets-এ workbench fixtures কিংবা styles পাওয়া যায়নি। [Build log](../.data/student-v4-build.log) · [Production verification](../.data/student-v4/production-verification.json)

## পরের পর্যায়ের আগে

Physical Android/iOS, installed PWA, screen reader, zoom এবং কম ক্ষমতার device-এর performance এই run-এ যাচাই হয়নি। ছয় palette ও placeholder marks দিয়ে পরীক্ষা হয়েছে। বাস্তব institute logo ও দীর্ঘ বাংলা text দিয়ে integration QA লাগবে। কয়েকটি blueprint composition study হিসেবে সংক্ষিপ্ত এবং sample timers browser-local।

Visual approval-এর পরে আগে Student shell ও next-action dashboard migrate করা যুক্তিযুক্ত। এরপর Practice/Flash player-এর focus mode, homework recovery surfaces, এবং শেষে ranking, inbox, install ও account। Actual academic level, mastery, streak, rank এবং achievement কেবল বিদ্যমান নির্ভরযোগ্য data থেকে দেখাতে হবে।
