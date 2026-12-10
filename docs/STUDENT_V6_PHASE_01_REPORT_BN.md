# SwiftMath Student V6 · Phase 01

## ফলাফল ও কাজের সীমা

`/student` এখন একটি interactive learning home। Exam বা Practice action ও Homework প্রথমে। এরপর Daily Mission, সাপ্তাহিক অগ্রগতি এবং প্রয়োজনমতো খুলে দেখার মতো Learning Path ও badges। V6 foundation এই পেজে opt-in। অন্য Student route-এ বিদ্যমান app shell ও page design ব্যবহার হয়।

## Baseline অডিট

- ১০ ডিসেম্বর ২০২৬-এ `main`-এর `edc7fcd` checkout থেকে V5-এর production build, একই synthetic Student এবং একই local PostgreSQL fixture দিয়ে mobile baseline নিয়েছি। ৩৯০×৮৪৪ px-এর Light screen-এ Resume বাটনের top ২৬৭ px ও প্রথম Homework row ৪০১ px ছিল। এ দুটি V5-এর কার্যকর hierarchy। [Baseline screenshots ও browser data](../.data/student-v6/before.json)
- Weekly accuracy, activity chart, পথের তিনটি milestone, শ্রেণির রেকর্ড ও পাঁচটি badge প্রায় সবই শুরু থেকে খোলা ছিল। মূল কাজ খুঁজে পাওয়া গেলেও নিজের অগ্রগতি পড়তে বেশি scroll লাগত। Unearned badge-এর পাশে অতীত কালের বর্ণনা milestone অর্জিত হয়েছে বলে ভুল ধারণা দিতে পারত।
- Shared shell-এর institute theme, effective permissions, notification indicator, mobile dock, back navigation, safe area ও keyboard-aware dock আচরণ আগে থেকেই আছে। Account ও installation flows-ও বিদ্যমান। এই অংশগুলো পুনর্ব্যবহার উপযুক্ত।
- বর্তমান gamification service streak, passes, level-up ও badge flags গোনে। এটি XP বা নির্ভরযোগ্য individual badge unlock timestamp রাখে না। Teacher/Admin-এর `student-progress` aggregate এই Student Home-এ যুক্ত করার প্রয়োজন হয়নি।
- V5 activity analytics-এ practice session-এর creation date এবং non-active status ব্যবহৃত হয়। Daily Mission-এর জন্য এ হিসাব যথেষ্ট নয়। Expired attempt বা রাতের মধ্যে শুরু হলেও পরদিন জমা হওয়া attempt যেন ভুল দিনে credit না পায়, তাই completion-এর জন্য `submittedAt` এবং `COMPLETED` ব্যবহার করা হয়েছে।

## বাস্তবায়ন ও design সিদ্ধান্ত

- **Continue learning** · একই Exam → Resume → eligible Practice priority আছে। Exam-এর warm surface, Practice-এর deep branded surface এবং locked/unassigned অবস্থার neutral surface দৃশ্যমান পার্থক্য করে। V6 CTA-এর presentation-এ একই server-side Practice ও Exam permission checks ব্যবহার করা হয়েছে। অনুমোদিত Resume link ও existing form actions চালু আছে।
- **Bead** · SwiftMath-এর abacus-inspired SVG companion। Greeting, Exam focus, unavailable practice, mission completion ও result-backed level-up mood আছে। Enter বা tap-এ native disclosure থেকে ছোট tip দেখা যায়। Animation সংক্ষিপ্ত এবং on demand। Repeat page load-এ badge celebration pop-up হয় না। সুনির্দিষ্ট badge unlock event সংরক্ষণের ব্যবস্থা এ phase-এ যোগ হয়নি।
- **Daily Mission** · ঢাকার মধ্যরাত থেকে server সময় পর্যন্ত নিজের institute-এর `COMPLETED` Standard Practice result পাওয়া গেলে **১/১**। একটি সীমিত `findFirst` query শুধু result ID ও level-up flag নেয়। Review, Challenge, Exam, timeout ও unfinished practice credit পায় না। Completed mission থেকে একই persisted result খোলা যায়। আলাদা mission table, XP বা adaptive recommendation engine প্রয়োজন হয়নি।
- **Performance ও Learning Path** · Accuracy ring বিদ্যমান weekly average ব্যবহার করে। Activity totals, milestones ও badges native disclosure-এ আছে। Current practice sub-level, class marks এবং achievement count সংকুচিত অবস্থায়ও পড়া যায়। Next achievement কোনো future level unlock-এর দাবি করে না।
- **Homework** · Dhaka day-এর deadline **Due today** দেখায়। Reviewed, returned বা resubmission-requested assignment-এ সর্বশেষ teacher comment-এর ছোট preview আছে। Homework route-এ পূর্ণ feedback ও submission workflow খোলা যায়। Student এবং institute scope, cancelled/archived exclusions ও result order আগের query pattern অনুসরণ করে।
- **Design system** · `foundations.css`-এ opt-in semantic theme roles, typography, spacing, radius, elevation, icon size, touch targets, easing, reduced motion, safe-area ও overlay layer-এর tokens আছে। `home.css` Dashboard-এর responsive composition ও components-এর styles রাখে। Light/Dark এবং institute branding inherited থেকে আসে। Wide layout বিদ্যমান container queries ব্যবহার করে।
- **Reusable components** · `ProgressRing`, `DailyMission`, `BeadMascot`। Loading/error/offline, Button, mobile navigation, Badge, install sheet এবং notification dialogs বিদ্যমান components ব্যবহার করে। Animation CSS transition ও keyframes-এ। Dashboard এবং নতুন ছোট components server-rendered। Phase 01-এ নতুন animation package বা client dependency যোগ হয়নি।

## Files

- **Added** · `components/student/v6/{foundations.css,home.css,progress-ring.tsx,daily-mission.tsx,bead-mascot.tsx}`, `server/student-daily-mission.ts`, `server/student-daily-mission.test.ts`।
- **Modified** · `app/student/page.tsx`, `app/student/dashboard-actions.test.ts`, `components/dashboard/student-dashboard.tsx`, `components/dashboard/student-dashboard.css`, `components/dashboard/learning-journey.tsx`, `server/student-dashboard-homework.ts`, `server/student-dashboard-homework.test.ts`।

## Before/After পরিমাপ ও স্কোর

৩৯০ px Light fixture-এ V5 থেকে V6-এ Resume-এর top **২৬৭ → ২৭৯ px**। সংক্ষিপ্ত streak context-এর জন্য ১২ px যোগ হয়েছে। প্রথম Homework row **৪০১ → ৪০৬ px**। দুটোই ৮৪৪ px viewport-এর প্রথম screen-এ রয়েছে। Daily Mission এই দুটির পরে এসেছে। [Visual comparison](../.data/student-v6/index.html)

নিচের স্কোরগুলো নির্দিষ্ট যাচাইয়ের। সামনে-পেছনের visual তুলনায় CTA, Homework এবং details-এর hierarchy মূল বিচার। Local evidence-এ ৯৮/১০০ overall acceptance নির্ধারণ করা হয়নি।

- **Visual design ও hierarchy · ১০/১৫ → ১৫/১৫**। প্রথম screen-এ primary action ও Homework-এর জন্য ৫ করে। Activity, milestones ও badges প্রয়োজনমতো খোলার জন্য আরও ৫।
- **Mobile responsiveness · ১৫/১৫ → ১৫/১৫**। ১১টি target width ও দুই theme-এ zero horizontal overflow-এর জন্য ১০। Populated primary CTA অন্তত ৪৮ px-এর জন্য ৫। Physical safe area ও keyboard আলাদাভাবে যাচাই বাকি।
- **Interactive UI/UX · পূর্ণ ১৫ পয়েন্ট unverified**। V6-এ Bead-এর keyboard disclosure, progress details ও actual result flow যাচাই করা হয়েছে। বাস্তব শিক্ষার্থীদের gesture ও discoverability study হয়নি।
- **Student engagement · ১৫ পয়েন্ট unverified**। Mission দেখা ও result review ক্লিক করা যায়। Retention বা motivation মাপার জন্য UAT data নেই।
- **Learning experience · পূর্ণ ১০ পয়েন্ট unverified**। Existing eligibility ব্যবহার করে next action এবং persisted mission completion যাচাই করা হয়েছে। শেখার ফলের পরিবর্তন মাপা হয়নি।
- **Navigation ও usability · পূর্ণ ১০ পয়েন্ট unverified**। Resume, Homework, notifications, install entry এবং theme persistence browser-এ পাস। বাস্তব একহাত ব্যবহারের পরীক্ষা হয়নি।
- **Performance · ১০ পয়েন্ট unverified**। Local LCP, CLS ও entry chunk measurements নিচে আছে। Production p75, INP ও animation FPS মাপা হয়নি।
- **Accessibility · ১০ পয়েন্টের automated ও keyboard evidence আছে**। Light/Dark axe scan এবং keyboard interaction পাস। Full WCAG AA conformance ও VoiceOver/TalkBack যাচাই হয়নি, তাই পুরো ১০ পয়েন্ট বরাদ্দ হয়নি।

Hierarchy ও responsive checklist মিলে **২৫/৩০ → ৩০/৩০**। অন্য বিভাগগুলোর জন্য পর্যাপ্ত comparative evidence না থাকায় overall score দেওয়া হয়নি।

### Local performance ও bundle

- ৩টি localhost navigation-এর median LCP **১৮০ → ২৬৪ ms**, median TTFB **২৮ → ৫২ ms**। প্রথম navigation-এর LCP **৮৩৬ → ১,১৩৬ ms**। উভয় run-এ observed CLS ছিল ০। V6 local runs ২.৫ s-এর মধ্যে ছিল এবং baseline-এর চেয়ে ধীর। একই Windows machine-এ build ও test-এর concurrent load ছিল। এটি field improvement অথবা production regression প্রতিষ্ঠা করে না।
- `/student` entry reference manifest-এ ১৩টি client JS chunk দুই build-এই আছে। Deduplicated gzip JS **১১৮,৪৫৮ → ১১৮,৪৪৮ bytes**। চারটি CSS chunk-এর gzip মোট **৩৪,২৪৮ → ৩৫,৯০৬ bytes**, অর্থাৎ **১,৬৫৮ bytes** বেশি। Manifest measurements browser cache বা production transfer size-এর সমতুল্য নয়।
- Production server/static JS ও JSON-এ দুটি synthetic QA marker-এর match শূন্য। [Bundle manifest comparison](../.data/student-v6/bundle.json) · [V5 measurements](../.data/student-v6/before.json) · [V6 measurements](../.data/student-v6/release.json)

## Functional, responsive ও regression QA

- **PASS** · Authenticated Chrome production build-এ ৩২০, ৩৬০, ৩৭৫, ৩৯০, ৩৯৩, ৪১২, ৪৩০, ৭৬৮, ১০২৪, ১৪৪০ ও ১৯২০ px, Light/Dark মিলে **২২টি case**। অতিরিক্ত ৮৪৪×৩৯০ landscape ও ৩২০ px-এ লম্বা বাংলা নামের case পাস। কোনো horizontal overflow বা browser runtime error ধরা পড়েনি।
- **PASS** · ৩৯০ px Light/Dark-এ axe WCAG A/AA checks-এ **০ violation**। Keyboard Enter দিয়ে mascot disclosure খোলা ও বন্ধ হয়েছে। Screen-reader testing বাকি।
- **PASS** · ৯টি authenticated browser flow। এতে Mascot, milestones, achievements, homework feedback ও class history খোলা, Resume, Scheduled Exam Start, Standard Practice Start ও submission, Mission ০/১ থেকে ১/১ ও নিজের Results, install guide sheet, Notifications, guest redirect, empty learner, permission denial, theme persistence এবং offline reconnect আছে। [Browser results](../.data/student-v6/release.json)
- **PASS** · অতিরিক্ত ২টি browser check-এ ৭০০ ms দেরি করা document load, reduced-motion preference এবং expired synthetic session থেকে sign-in redirect যাচাই হয়েছে। Reduced-motion-এর প্রথম exact-zero assertion browser-এর `1e-05s` computed value-তে আটকে যায়। Sub-millisecond duration-এর assertion দিয়ে পুনঃপরীক্ষা পাস করেছে। [Extra browser checks](../.data/student-v6/extra-browser.json)
- **PASS** · TypeScript, Windows production build `kCGp5X5RAHxQ7lKbxGqQ0`, ESLint, final focused tests **৩১/৩১**, full Vitest **৬১২ pass ও ১৩০ configured skip**, isolated PostgreSQL Practice integration **৩/৩**। Full lint-এ আগের ৬টি warning, changed-file lint clean। PostgreSQL integration-এর আগে ও পরে isolated source fingerprint মিলে গেছে। [Build](../.data/student-v6/release-build.log) · [Full suite](../.data/student-v6/vitest-final.log) · [Focused suite](../.data/student-v6/focused-final.log) · [Lint](../.data/student-v6/lint.log) · [PostgreSQL](../.data/student-v6/practice-db.log)
- **Evidence** · [Before/after gallery](../.data/student-v6/index.html) · [Pending exam mobile](../.data/student-v6/screens/after-exam-390.png) · [Unassigned mobile](../.data/student-v6/screens/after-unassigned-390.png) · [Long names at 320 px](../.data/student-v6/screens/after-long-start-320.png)

## সীমাবদ্ধতা ও Phase 02 readiness

Foundation ও Dashboard লোকাল visual UAT-এর জন্য প্রস্তুত। Phase 02-এ একই theme roles, touch targets ও native controls opt-in করা যাবে। Badge unlock-এর নির্ভরযোগ্য event history ভবিষ্যতে তৈরি করলে একবারের automatic celebration বিবেচনা করা যাবে।

Physical Android/iOS, notch ও OS keyboard, TalkBack/VoiceOver, native PWA installation, field Core Web Vitals, Linux x64 Sharp এবং injected server-error/loading-transition behaviour এই phase-এর QA-তে সম্পূর্ণ যাচাই হয়নি। বিদ্যমান Student route error, loading ও private offline handling চালু রয়েছে। লোকাল build এবং synthetic data দিয়েই কাজ হয়েছে। Phase 02 ও production rollout stakeholder review-এর পরে শুরু করার জন্য অপেক্ষায় আছে।
