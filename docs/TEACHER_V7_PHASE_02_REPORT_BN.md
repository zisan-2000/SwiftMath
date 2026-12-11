# SwiftMath V7 Teacher · Phase 02

**১১ ডিসেম্বর ২০২৬ · ঢাকা · baseline `6b93ca7`।**

Phase 02 Phase 01-এর Teaching Desk, Student Directory, single-record Homework Review ও direct mobile dock থেকে শুরু করেছে। Teacher workflows-এ classroom lists, marks entry, assessment windows, Homework schedules, Flash Studio, insights ও personal settings সাজানো হয়েছে। [২৪ Teacher routes ও shared account coverage](TEACHER_V7_PHASE_02_COVERAGE_BN.md) · [আগের reference](TEACHER_V7_PHASE_01_REPORT_BN.md#phase-01-final-refinement)

## Design ও implementation

- **Classroom।** Assigned groups এক list-এ। Classroom overview-এ group totals ও task links। Group roster-এ নাম/contact দিয়ে search, compact academic/practice context এবং disclosure-এর ভেতর অনুমোদিত level/password actions। Student profile-এ learning overview ও date-wise class marks আলাদা। Group settings-এ effective/default time ও override পাশাপাশি। [Group index](../app/teacher/groups/page.tsx) · [Roster](../components/teacher/group-students-list.tsx)
- **Class marks।** একই input/attendance controls narrow screen-এ student-first rows ও wide screen-এ aligned columns ব্যবহার করে। Enter দৃশ্যমান পরের editable mark-এ যায়। Save bar desktop/mobile viewport অনুযায়ী অবস্থান নেয়। Existing class date ID, revision, hidden filtered students, blank/absent rules এবং bulk marks action বজায় থাকে। [Marks editor](../components/teacher/class-performance-entry-form.tsx)
- **Tasks।** Exams open, upcoming ও closed অনুযায়ী ভাগ করা। Group schedule editor, existing question count/attempt count এবং confirm-before-cancel। Homework index থেকে submitted queue, group schedules এবং history-তে সরাসরি যাওয়া যায়। Global history-তে filters ও expandable record detail আছে। [Exam list](../components/teacher/teacher-scheduled-exams.tsx) · [Homework history](../app/teacher/homework/history/page.tsx)
- **Session recovery।** Teacher review-তে structured `401`/identity-mismatch `403` form-কে mounted রাখে। Teacher আলাদা tab-এ একই account-এ sign in করে নিজে retry করেন। API session, active account/institute, teacher capability ও originating user/institute মিলিয়ে existing scoped review transaction-এ যায়। Previous grade ও optimistic timestamp rules একই। Draft browser memory-তে থাকে। Closing, reload বা OS process termination-এর পর restoration আলাদা persistence design চায়। [Review transport](../app/api/teacher/homework/review/route.ts) · [Draft UI](../components/homework/homework-review-form.tsx)
- **Flash।** Studio থেকে Question Library, Assignments/Results এবং Levels পর্যন্ত সরাসরি navigation। Existing editor, live phase colors, stage timing ও graded Student Flash behavior reuse হয়েছে। Question sets-এ prompt/sequence, assignment-এ authorized attempt/result এবং levels-এ existing rules। [Flash pages](../components/flash-anzan/flash-pages.tsx)
- **Insights ও personal।** Group completion/accuracy, readable daily data, report builder এবং দ্রুত-স্ক্যানযোগ্য rankings। Teacher Inbox-এ date grouping, unread state ও alert settings। Activity Dhaka date sections-এ। Teacher account-এ profile, password, notification controls ও shared install entry। [Analytics](../app/teacher/groups/%5BgroupId%5D/analytics/page.tsx) · [Account](../app/account/page.tsx)
- **Design system।** `TeacherWorkspaceSection`, `TeacherFacts` ও `TeacherWorkspaceLink` reuse করে form, record list ও summary-তে consistent spacing এবং motion। Existing warm paper, Iris, responsive navigation, visible focus ও semantic colors ব্যবহার হয়েছে। [Components](../components/teacher/v7/workspace.tsx) · [Scoped CSS](../app/teacher/teacher-v7.css)

## Verification environment

Local Windows production builds, loopback PostgreSQL, synthetic teacher/roster/assignments, Chromium Android viewport এবং local private photo storage। Existing isolated DB restart-এ crash recovery চলাকালে প্রথম integration attempts connection refusal পেয়েছিল। Server ready হওয়ার পরে আবার চালানো হয়েছে। Production DB, live deployment এবং browser credentials evidence-এর অংশ নয়।

## Verification ফল

- **TypeScript, ESLint ও Windows production build পাস।** ESLint-এ ০ error, আগের ৬ warning। Vitest **৬৪৬ pass, ১৩০ configured skips, ০ fail**। নতুন review API suite-এ ৫টি case। Production JS/HTML/RSC marker scan-এ synthetic fixture বা QA harness পাওয়া যায়নি। [TypeScript](../.data/teacher-v7-phase02/types-ready.log) · [ESLint](../.data/teacher-v7-phase02/lint-ready.log) · [Vitest](../.data/teacher-v7-phase02/unit-ready.log) · [Build](../.data/teacher-v7-phase02/build-ready.log)
- **Isolated PostgreSQL ১২৭/১২৭।** Class Performance ১৫, Group Assignments ২২, Homework ৩১, Reports ১২, Flash ৪৭। প্রতিটি suite-এর harness original test DB-এর আগে/পরের read-only fingerprint মিলিয়েছে। [Class marks](../.data/teacher-v7-phase02/db-class-performance.log) · [Assignment](../.data/teacher-v7-phase02/db-group-assignments.log) · [Homework](../.data/teacher-v7-phase02/db-homework-uploads.log) · [Reports](../.data/teacher-v7-phase02/db-reports.log) · [Flash](../.data/teacher-v7-phase02/db-flash-anzan.log)
- **Responsive ৬২৪ case।** ২৬ view, ১২ width, Light/Dark। ২৪ Teacher route-এর সঙ্গে shared Account ও Flash builder-এর `new` state আছে। ৩৯০ px-এ **৫২ axe scan**, final matrix-এ detected violation ও document overflow ০। প্রথম run-এ Profile table overflow, Homework schedule badge ও shared colors-এর contrast issue পাওয়া যায়। List layout এবং scoped color rules প্রয়োগ করে matrix আবার চালানো হয়েছে। [Final matrix](../.data/teacher-v7-phase02/after-matrix.json) · [Initial findings](../.data/teacher-v7-phase02/candidate-matrix.json)
- **Authenticated workflows ১০/১০।** Group navigation/roster/profile, marks search/decimal ও filtered save, group exam forms, Homework review, Flash builder/play, report/ranking ও Account/role isolation যাচাই হয়েছে। Local grading test-এ missing session ও wrong identity-তে grade অক্ষত, same account দিয়ে explicit retry-এর পরে নতুন score/comment PostgreSQL-এ পাওয়া গেছে। ২০০% text-scale ও simulated keyboard shrink পাস। Captured runs-এ initial locator/rate-limit/fixture failures রাখা আছে। [Final workflows](../.data/teacher-v7-phase02/workflow-closeout.log) · [Text-scale failure reproduction](../.data/teacher-v7-phase02/workflow-final.log) · [First run](../.data/teacher-v7-phase02/workflow-first.log)
- **PWA ও অতিরিক্ত checks।** Manifest/service-worker/sign-in smoke, Teacher Account install guide, invalid/valid exam schedule এবং cancel, private photo 503 → reopen retry পাস। ১০১+ student marks list-এ exact-name search পাস। [PWA smoke](../.data/teacher-v7-phase02/pwa-ready.log) · [Exam/install/photo](../.data/teacher-v7-phase02/extras.log) · [Large roster retest](../.data/teacher-v7-phase02/large-roster.log)
- **Read-only regression।** Scoped Teacher-এর edit permissions deny করে saved marks, effective timers ও question route দেখা গেছে। Edit/delete controls অনুপস্থিত ছিল। Timer input বদলালে unsaved state দেখা যায় এবং মূল মান ফেরালে message সরে যায়। Final build-এর Marks/Settings-এ ৪৮ responsive case ও চার axe scan আবার চালিয়ে consolidated matrix-এ যোগ হয়েছে। প্রথম read-only harness Next hydration-এর hidden duplicate link-এ থেমেছিল। Role-based visible link selector দিয়ে rerun পাস। [Read-only rerun](../.data/teacher-v7-phase02/read-only-rerun.log) · [First run](../.data/teacher-v7-phase02/read-only.log) · [Targeted matrix](../.data/teacher-v7-phase02/ready-matrix.json)

## Visual review ও quality

[Phase 01 / Phase 02 comparison gallery](../.data/teacher-v7-phase02/index.html) · [Pre-V7 reference](../.data/teacher-v7-refine/index.html) · [Per-route scorecard](TEACHER_V7_PHASE_02_COVERAGE_BN.md#individual-quality-scorecard)

Classroom overview-এ তিনটি tall metric card-এর জায়গায় একটি compact summary এসেছে। Marks-এ horizontal spreadsheet-এর প্রয়োজন সরেছে। Homework History-তে first viewport-এ filter form-এর পরিবর্তে record তালিকা দেখা যায়। Initial Profile এবং marks ২০০% text-scale run-এ যে layout সমস্যাগুলো দেখা গেছে, browser logs-এ সেগুলোর repro রাখা হয়েছে।

## Performance

একই synthetic fixtures ও ৩৯০×৮৪৪ local Chromium profile। ৪× CPU, ১২৫ ms latency, ২.৫ Mbps downlink। ৪ load-এর প্রথমটি বাদ দিয়ে প্রতিটি route-এর median নেওয়া হয়েছে। Phase 01 → Phase 02 median LCP **Marks ৪৩২ → ৪৮৮ ms**, **Directory ৪৯২ → ৫২০ ms**, **Review ৫৪৮ → ৫১৬ ms**। সব retained sample ২.৫ s-এর মধ্যে এবং CLS ০। Lab Directory keyboard sample-এর সর্বোচ্চ event ১০৪ → ১২৮ ms। Production field INP মাপা হয়নি। [Raw readings এবং asset bytes](../.data/teacher-v7-phase02/comparison-perf.json)

Initial HTML-referenced JS gzip পরিবর্তন Marks +২১ B, Directory −৫৩ B, Review +৪৩৪ B। Shared CSS ২৬,৬৬৯ → ২৭,৭৮৯ B। Benchmark যে build-এ হয়েছে তার পরে heading action-এর ২০০% text-scale CSS fix যোগ হয়েছে। প্রথম performance run local auth rate limit-এ থেমেছিল। [Complete benchmark log](../.data/teacher-v7-phase02/performance-rerun.log) · [First run](../.data/teacher-v7-phase02/performance.log)

## Readiness

**READY WITH CONDITIONS · local visual review।** Coverage score ৮৯.৩/১০০ average, ৮৭–৯২ range। ২৬টির কোনোটিকে ৯৫/১০০ বলা হয়নি। Release readiness-এর জন্য physical Android/iPhone PWA, real TalkBack/VoiceOver, Linux private Blob staging এবং stakeholder feedback দরকার। Session save recovery browser memory ও একই reauthenticated Teacher account-এ সীমাবদ্ধ।

## Phase 03 blueprint

1. Physical Android/iPhone installed PWA-তে dock/back, text scale, landscape, safe-area insets ও actual keyboard নিয়ে marks entry এবং grading চালান। TalkBack/VoiceOver-এ labels, dialogs, errors ও focus restoration যাচাই করুন।
2. Staging Linux-এ private Blob access, authorized history ও preview retry যাচাই করুন। Slow network, expired session, reauthentication, OS suspend/resume ও forced app close আলাদা case।
3. Teacher users দিয়ে marks entry, homework triage ও Flash presentation চালিয়ে task completion সময় যাচাই করুন। Long homework history ও low-end Android scrolling profile করুন। Production field LCP/CLS/INP সংগ্রহ করুন।
4. Route scorecard-এর সবচেয়ে দুর্বল workflow-এ stakeholder feedback প্রয়োগ করুন। Institution policy অনুযায়ী নতুন exam result surface বা durable encrypted draft recovery প্রয়োজন হলে আলাদা scope review করুন।
