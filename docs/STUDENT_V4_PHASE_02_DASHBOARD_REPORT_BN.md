# SwiftMath V4 · Phase 02 Student Dashboard

`/student` এখন শিক্ষার্থীর পরের কাজ, সময়সীমা, শেখার অগ্রগতি ও অর্জন এই ক্রমে সাজায়। Dashboard-এ Mathematics Atelier V4-এর রং, Geist typography, সংখ্যার font, focus tokens ও abacus artwork ব্যবহৃত হয়েছে।

- **Dashboard preview** · [http://localhost:3000/student](http://localhost:3000/student) · স্থানীয় dev server-এ Student হিসেবে sign in করুন।
- **Visual gallery** · [আগের ও নতুন Dashboard এবং তিনটি study](../.data/student-v4-phase2/index.html)। সব ছবি স্থানীয় Chromium-এ synthetic data দিয়ে তোলা। গ্যালারির ছবিতে ক্লিক করলে সম্পূর্ণ capture খুলবে।
- **Development studies** · [Editorial](http://localhost:3000/dev/design-system/student-v4/dashboard?direction=editorial) · [Journey](http://localhost:3000/dev/design-system/student-v4/dashboard?direction=journey) · [Bento](http://localhost:3000/dev/design-system/student-v4/dashboard?direction=bento)

## আগের Dashboard-এর audit

- Page title ও welcome heading কাছাকাছি visual weight পেত। Hero-র install ও Flash shortcut-এর সঙ্গে আসল learning action-ও মনোযোগ ভাগ করত।
- Mobile-এ Homework deadline-এর আগে learning path ছিল। Weekly goal আর activity আলাদা section-এ overlap করত। একই আকারের panel-এ primary ও supporting metrics দেখতে কাছাকাছি গুরুত্বের মনে হতো।
- ৩৯০, ৭৬৮ ও ১৪৪০ পিক্সেলে দুই theme-এই layout viewport-এর মধ্যে ছিল। ৩৯০ পিক্সেলের দুই theme-এ baseline axe scan-এ violation পাওয়া যায়নি।
- ৩৯০ পিক্সেলের capture-এ আগের main content-এর scroll height ছিল প্রায় ৩,৭৬০ px, নতুনটিতে ২,৮৮৯ px। দুই capture-এ একই synthetic persona ব্যবহার করা হয়েছে। রেকর্ডের পরিমাণে সামান্য পার্থক্য আছে, তাই সংখ্যাগুলো ওই views-এর তুলনা।

## তিনটি layout study

1. **Editorial Learning Hub** · অসমমিত hero-তে welcome, পরের কাজ ও abacus। সরাসরি নিচে deadlines। Desktop ও mobile-এ সুস্পষ্ট শুরু পাওয়া গেছে। [Desktop](../.data/student-v4-phase2/studies/editorial-1440.png) · [Mobile](../.data/student-v4-phase2/studies/editorial-390.png)
2. **Interactive Learning Journey** · ধারাবাহিক milestone-এ শেখার পথ বোঝা সহজ। Mobile-এ path আগে রাখলে deadline আরও নিচে চলে যায়। [Desktop](../.data/student-v4-phase2/studies/journey-1440.png) · [Mobile](../.data/student-v4-phase2/studies/journey-390.png)
3. **Mathematical Bento Studio** · activity, deadlines ও next step ঘন grid-এ বসে। Desktop-এ তথ্য একসঙ্গে দেখা যায়, আর mobile-এ সমান গুরুত্বের panel-গুলোর মধ্যে পরের কাজ খুঁজতে বাড়তি সময় লাগে। [Desktop](../.data/student-v4-phase2/studies/bento-1440.png) · [Mobile](../.data/student-v4-phase2/studies/bento-390.png)

চূড়ান্ত layout-এর শুরুতে Editorial-এর action hierarchy বেছে নিয়েছি। তারপর Journey-এর milestone trail এবং Bento-এর compact activity ও performance grid ব্যবহার করেছি। সরু viewport-এ abacus illustration বাদ যায়, আর learning identity-এর আগে action দেখা যায়।

## Section, component ও data source

- **Welcome ও Next action** · `StudentDashboard` এবং route-এর server-rendered action। নাম, group, Academic Level ও practice sub-level বিদ্যমান profile থেকে আসে। Pending exam, unfinished session ও eligibility বিদ্যমান loaders এবং `checkStudentLevelAccess` থেকে আসে। Start Exam ও Start Practice আগের server actions-এই যায়। Exam error alert এবং practice submit-এর pending অবস্থাও এখানে দেখা যায়।
- **Homework** · `HomeworkSummary` ও `HomeworkRow`। Student এবং institute দিয়ে scoped expectation, occurrence ও সবচেয়ে নতুন attempt পড়ে। সময় ঢাকার হিসেবে দেখায়। সামনে আসা সর্বোচ্চ আটটি ও feedback-এর জন্য প্রাসঙ্গিক সর্বোচ্চ তিনটি আগের record থেকে চারটি preview row বাছাই করা হয়, যার প্রথম দুটি সরাসরি দেখা যায়। Homework link-এ পুরো তালিকা পাওয়া যায়।
- **Learning path** · `LearningJourney`। Current sub-level, বিদ্যমান practice milestone, লক্ষ্য ও eligibility থেকে তৈরি। Mobile-এ milestone-গুলো vertical trail।
- **Weekly activity** · `PracticeActivity`। Standard Practice-এর শেষ সাত দিনের finished/passed counts ও বিদ্যমান streak। স্কেল actual daily maximum ব্যবহার করে। Passed bar-এ pattern আছে, screen-reader description আছে এবং `Daily counts` খুললে সাত দিনের সংখ্যা পড়ে দেখা যায়।
- **Practice performance** · `PracticeSummary`। সাত দিনের average accuracy, attempts ও pass rate। Institute ranking-এর সময়সীমা আলাদা করে all time লেখা আছে এবং existing ranking route খোলে।
- **Classroom performance** · `ClassroomSummary` ও `AcademicRecords`। Existing history service-এর overall percentage, marks, recorded classes ও attendance। তিনটির বেশি record থাকলে disclosure-এ দেখা যায়।
- **Achievements** · `StudentBadgesPanel`। Gamification summary থেকে অর্জিত badge, locked badge-এর শর্ত ও progress। V4 achievement illustration এবং dashboard progress primitive পুনর্ব্যবহার করা হয়েছে।

## পরিবর্তিত ফাইল

- `app/student/page.tsx` · data composition, exam/practice action state ও error presentation।
- `components/dashboard/student-dashboard.tsx` ও `components/dashboard/student-dashboard.css` · editorial layout, charts, disclosures এবং route-scoped responsiveness।
- `components/dashboard/learning-journey.tsx`, `components/student/student-badges-panel.tsx`, `components/student/dashboard-start-practice-button.tsx` · progression, achievement ও pending feedback।
- `server/student-dashboard-homework.ts` · Dashboard-এর সীমিত, read-only Homework preview।
- `app/student/dashboard-actions.test.ts` ও `server/student-dashboard-homework.test.ts` · action wiring, locked state, Homework access scope, status ও ordering।
- `app/dev/design-system/student-v4/dashboard/page.dev.tsx` ও `dashboard-study.css` · non-production layout previews।
- এই রিপোর্ট ও `.data/student-v4-phase2/` · review gallery, browser captures এবং স্থানীয় পরীক্ষার evidence।

## চূড়ান্ত screenshot

- **Desktop ১৪৪০ px** · [আগে](../.data/student-v4-phase2/before/dashboard-light-1440.png) · [Light](../.data/student-v4-phase2/after/dashboard-light-1440.png) · [Dark](../.data/student-v4-phase2/after/dashboard-dark-1440.png)
- **Tablet ৭৬৮ px** · [আগে](../.data/student-v4-phase2/before/dashboard-light-768.png) · [Light](../.data/student-v4-phase2/after/dashboard-light-768.png) · [Dark](../.data/student-v4-phase2/after/dashboard-dark-768.png)
- **Mobile ৩৯০ px** · [আগে](../.data/student-v4-phase2/before/dashboard-light-390.png) · [Light](../.data/student-v4-phase2/after/dashboard-light-390.png) · [Dark](../.data/student-v4-phase2/after/dashboard-dark-390.png)
- **Student states** · [Unassigned](../.data/student-v4-phase2/states/new-unassigned-light.png) · [Locked](../.data/student-v4-phase2/states/locked-prerequisite-light.png) · [Active practice](../.data/student-v4-phase2/states/active-practice-light.png) · [Active exam](../.data/student-v4-phase2/states/active-exam-dark.png) · [Homework](../.data/student-v4-phase2/states/homework-deadlines-and-feedback.png) · [Extensive history](../.data/student-v4-phase2/states/extensive-history-desktop.png)

## যাচাই

- **Responsive** · ৩২০, ৩৭৫, ৩৯০, ৪৩০, ৭৬৮, ১০২৪, ১২৮০, ১৪৪০ ও ১৯২০ px, প্রতিটি Light ও Dark। ৮৪৪×৩৯০ landscape-ও দেখা হয়েছে। Horizontal overflow পাওয়া যায়নি। Primary action ৪৬ px এবং ৩২০ px-এ ৭০.৫ px dock-এর জন্য ৮৩.২ px bottom padding মাপা হয়েছে। ছয়টি institute palette, দীর্ঘ বাংলা ও ইংরেজি নাম এবং ১৪০টি অতিরিক্ত synthetic practice session দিয়ে reflow পরীক্ষা হয়েছে।
- **Accessibility** · WCAG 2.2 AA পর্যন্ত নির্বাচিত axe rules দিয়ে ২২টি scan-এ ০ violation। Keyboard focus ও Tab order, ৭ দিনের chart descriptions ও disclosure, exam pending/error feedback এবং `prefers-reduced-motion` browser-এ দেখা হয়েছে।
- **Authenticated flows** · ৯টি browser scenario পাস। Start ও Resume Practice, saved draft, available/blocked/active exam, concurrent Start Exam-এ একটি attempt, দুই tab-এ manual reload ছাড়াই saved Results, Homework link ও feedback, Ranking link, Notifications, Account ও theme switch, Flash Anzan flag, empty/locked state এবং loading থেকে Dashboard। [Browser evidence](../.data/student-v4-phase2/dashboard-verification.json)
- **Automated checks** · `npx tsc --noEmit` সফল। `npm run lint`-এ ০ error এবং বিদ্যমান ৬ warning। `npm test -- --maxWorkers=2`-এ ৫৮০ pass, ০ fail, ১২২ skip। Isolated Windows build copy-তে `npm run build` সফল। Windows-এ repo-এর Linux Sharp artifact check skip হয়েছে। [Unit test output](../.data/student-v4-phase2/tests.log) · [Build output](../.data/student-v4-phase2/build.log)

- **Production-build smoke test** · Dashboard-সহ ১১টি Student destination এবং Teacher, Admin ও Super Admin-এর Dashboard ও Account মিলিয়ে ৬টি staff view authenticated Chromium-এ HTTP ২০০ দিয়েছে। Dashboard style ও markup কেবল `/student`-এ পাওয়া গেছে। Guest ও signed-in Student দুই ক্ষেত্রেই Workbench ও studies route HTTP ৪০৪। Manifest এবং ৭৪৫টি compiled asset-এ development study ও synthetic fixture marker পাওয়া যায়নি। [Production smoke evidence](../.data/student-v4-phase2/production-smoke.json)
- **Screenshot gallery** · ৪৪টি capture path যাচাই করা হয়েছে। ৩৯০ px Chromium-এ gallery খুলে প্রথম full-resolution screenshot-এ navigation পরীক্ষা করা হয়েছে।

## Design quality

- **Visual craftsmanship · ১৩/১৫** · Welcome, deadlines, milestone ও insights-এর আলাদা composition ১৪৪০ px light/dark capture-এ দেখা যায়।
- **Originality ও mathematical identity · ১৩/১৫** · Welcome-এর abacus, connected milestone এবং achievement artwork V4-এর নিজস্ব visual language ধরে।
- **Information hierarchy · ১৪/১৫** · ৩৯০ px-এ primary action প্রায় y=৩১৮ px এবং Homework progression-এর আগে। Active exam ও practice আলাদা label পায়।
- **Learning experience · ৯/১০** · Assigned, unassigned ও locked state-এ একই জায়গায় বর্তমান ধাপ ও করণীয় পাওয়া যায়।
- **Typography ও spacing · ৯/১০** · বাংলা ও ইংরেজি দীর্ঘ নাম দিয়ে ৩২০ px reflow পরীক্ষা করা হয়েছে। Marks ও percent-এ numeric typography আছে।
- **Data visualization · ৯/১০** · Scale, passed pattern ও exact counts আছে। সাত দিনের chart ও all-time ranking স্পষ্টভাবে আলাদা।
- **Responsive experience · ৯/১০** · ৩২০–১৯২০ px portrait-width coverage ও landscape capture আছে। ৩২০ px-এ dock clearance প্রথম browser run-এর পর বাড়ানো হয়েছে।
- **Accessibility · ৮/১০** · Automated contrast, headings, keyboard focus, status ও reduced-motion evidence আছে। Physical screen-reader review বাকি।
- **Motion ও performance · ৪/৫** · Hero-র CSS motion reduced-motion preference মেনে চলে। Chart ও disclosures server markup/CSS-এ থাকে। Low-end device profile বাকি।

**মোট · ৮৮/১০০।** এই মূল্যায়ন local browser evidence ও design review-এর ভিত্তিতে।

## যাচাইয়ের সীমা

- Physical Android/iOS, screen reader ও low-end device performance **NOT VERIFIED**। CSS safe-area token ও mobile dock clearance Chromium viewport-এ দেখা হয়েছে। বাস্তব device inset-এর পরীক্ষা বাকি।
- Homework panel একটি সীমিত preview। বিস্তারিত assignment history Homework page-এ আছে। Dashboard-এ আলাদা speed summary বা পূর্ণ curriculum map নতুন করে যোগ করা হয়নি।
- Preview, tests ও production build স্থানীয়। Production deployment করা হয়নি। Phase 03 শুরুর আগে stakeholder visual review বাকি।
