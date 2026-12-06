# SwiftMath V4 · Phase 06 Homework Assignment Workspace

## Baseline ও design

৬ ডিসেম্বর ২০২৬-এ isolated PostgreSQL ও authenticated Student session দিয়ে `/student/homework` পরীক্ষা করেছি। ৩৯০ px viewport-এ প্রথম assignment ৩১৫ px থেকে শুরু হতো। তার আগে filter ও section heading ছিল। Ready ও overdue assignment-এর পূর্ণ form একসঙ্গে পেজে থাকায় দ্বিতীয় কাজ ও teacher feedback খুঁজতে বেশি scroll লাগত। Due ও opens একই স্তরে ছিল, selected photo-এর preview ছিল না, এবং একই file input-এ camera hint ছিল। Existing upload progress, retry ও private photo endpoints কার্যকর ছিল। [Baseline measurements](../.data/student-v4-phase6/baseline.json) · [Before screenshots](../.data/student-v4-phase6/index.html)

- **A · Homework Atelier** · বড় assignment title, হাতের অঙ্কের worksheet ও পাশে agenda। Desktop-এ প্রথম কাজ দ্রুত চেনা যায়। Mobile-এ illustration সরিয়ে জায়গা বাঁচানো হয়েছে।
- **B · Assignment Journey Studio** · First photo, Final photo এবং Teacher review একই ক্রমে দেখা যায়। প্রথম photo save হওয়ার পরে শুধু final step সক্রিয় থাকে।
- **C · Precision Homework Workspace** · Due time এবং ছোট assignment rows ভালোভাবে scan করা যায়। Desktop-এ বাম পাশে agenda রাখায় কিছুটা মনোযোগ সরে যায়।

Final composition-এ A-এর assignment-first layout, B-এর submission steps ও C-এর compact history ব্যবহার করেছি। নির্দিষ্ট assignment-এর upload screen-এ scroll ও interaction প্রয়োজন অনুযায়ী থাকে। প্রথম assignment ৩৯০ px-এ প্রায় ১৭০ px থেকে শুরু হয়। তিনটি study একই synthetic data-তে browser-rendered এবং আলাদা local gallery-তে আছে। [৩৫টি browser capture-এর gallery](../.data/student-v4-phase6/index.html)

## Workspace ও data source

- **Featured assignment এবং agenda।** `getStudentHomework` থেকে নিজের institute-এর expectation, occurrence windows ও latest attempt পাওয়া যায়। Due time এখন সবচেয়ে prominent। খোলা ও এখনও past due হয়নি এমন কাজ আগে, তারপর past-due কাজ। প্রতি ভাগে নিকটবর্তী due time আগে। Upcoming state তখনই দেখায় যখন বিদ্যমান expectation ও `opensAt` আছে। [Student route](../app/student/homework/page.tsx) · [Homework query](../server/homework.ts)
- **Deadline এবং timer।** Dhaka date/time server থেকে render হয়। Featured deadline-এর remaining display server snapshot ও monotonic elapsed time ধরে চলে। সক্রিয় attempt-এ visible timer policy থাকলে elapsed ও time-limit-এর মধ্যে কত সময় বাকি তা দেখা যায়। Database-এর official deadline, start ও submit timestamp দিয়ে server lateness এবং overtime নির্ধারণ করে। বিদ্যমান policy-তে late upload গ্রহণযোগ্য হলে UI-তে সেটি বলা আছে। [Timer presentation](../components/student/homework-live-timer.tsx)
- **First photo।** Page number type বা history থেকে select করা যায়। Device picker, supported mobile capture hint এবং memory-only preview দিয়ে ছবি review, replace বা remove করা যায়। Server verification ও transaction-এ first photo save হওয়ার পরেই attempt ও timer শুরু হয়। Preview বা নির্বাচন থেকে upload request হয় না। [Uploader](../components/homework/homework-photo-upload.tsx)
- **Final photo।** Server-এর in-progress attempt, page এবং প্রথম photo-এর authorized link দেখা যায়। Final photo verified save হলে history-তে Awaiting review আসে। Duplicate click guard, upload ticket, private Blob flow, MIME/size/hash ও decoder checks, retry ও existing reconciliation একই flow-তে থাকে। Preview-এর Blob URL replace/remove/unmount-এ revoke হয়। Unsupported preview-তে message আসে এবং upload validation আগের নিয়মেই চলে। [Upload architecture](homework-upload-implementation-report-bn.md)
- **Feedback ও history।** Actual score, teacher comment, submission date, review date এবং authorized photos collapsible assignment history-তে। Latest server status ও বর্তমান filters বজায় থাকে। আলাদা instructions field বা fixed attempt cap Homework schema-তে নেই। UI বর্তমান attempt number ও persisted resubmission status ব্যবহার করে। [Prisma Homework models](../prisma/schema.prisma)
- **Authorization।** Route session থেকে owner-scoped rows নেয়। Upload controls বিদ্যমান submit permission দিয়ে filter হয়। Server uploads, photo access, content headers ও service-worker routing আগের guards ব্যবহার করে।

## Verification

- **PASS · Homework PostgreSQL ৩১/৩১।** Verified images, tenant isolation, retries, duplicate finalization, late timing, validation এবং storage/DB failure handling। [Isolated DB log](../.data/student-v4-phase6/homework-db.log)
- **PASS · Browser submission evidence।** প্রথম suite ৭/৮। Preview/remove ও invalid file কোনো submission লেখেনি। Interrupted First transfer retry করে একটিই attempt হয়েছে। Owner photo bytes পেয়েছে, একই institute-এর peer ও foreign student ৪০৪ পেয়েছে। প্রথম deadline-crossing run-এ test fixture database-এর timezone থেকে ভুল deadline লিখেছিল। UTC fixture দিয়ে retest-এ actual late submission, হারানো successful response ও Retry/Recover যাচাই হয়েছে। Response হারানোর আগে committed submission এবং retry-এর পরে একই ID ও timestamps পাওয়া গেছে। [Browser suite](../.data/student-v4-phase6/browser.json) · [Edge retest](../.data/student-v4-phase6/edge-browser.json)
- **PASS · Camera affordance।** Emulated Android-এ capture capability unavailable হলে device picker কাজ করেছে। Capability simulate করে camera button থেকে environment capture input, selected photo ও preview পর্যন্ত যাচাই হয়েছে। [Camera trace](../.data/student-v4-phase6/camera.json)
- **PASS · Responsive ও accessibility।** নির্ধারিত নয়টি width-এর ১৮ light/dark layout, landscape, ৩৯০ px-এ keyboard field traversal এবং axe WCAG A/AA scan। Layout overflow ০, axe violation ০। ছয়টি institute palette ও দীর্ঘ বাংলা/ইংরেজি title-এর ৩২০ px matrix আরও ১২টি layout cover করেছে। Permission-denied fixture-এ form unavailable এবং server ৪০৩। [Layout checks](../.data/student-v4-phase6/browser.json) · [Axe](../.data/student-v4-phase6/axe.json) · [Palettes ও permission](../.data/student-v4-phase6/edge-browser.json)
- **PASS · Previous phases।** Phase 01–05.3-এর browser assessment regression ১২/১২। Flash PostgreSQL ৪৭/৪৭ ও HTTP ৬২/৬২। Scheduled Exam result recovery, deadline, concurrent submission, Practice, Challenge, Review এবং Flash saved result যাচাই হয়েছে। [Browser regression](../.data/student-v4-phase6/regression/browser-results.json) · [Flash PostgreSQL](../.data/student-v4-phase6/flash-db.log) · [Flash HTTP](../.data/student-v4-phase6/flash-http.log)
- **PASS · Production upload ও privacy।** Windows production-mode mock Blob suite ৫৬/৫৬। Production Chromium service worker authenticated Homework বা private photo cache করেনি। Offline অবস্থায় দুটোই পাওয়া যায়নি। Sign-out-এর পর online photo request login-এ redirect হয়েছে। প্রথম PWA harness-এ reconnect navigation-এর সময় browser context বদলেছিল। Retest-এ context-independent HTTP request দিয়ে sign-out check পাস হয়েছে। [Production upload](../.data/student-v4-phase6/sharp-final.log) · [Production isolation ও PWA](../.data/student-v4-phase6/production-isolation.json)
- **PASS · Final technical gates।** TypeScript ও Windows production build `MuabdzTOifpldmC9Aym65` পাস। ESLint ০ error ও ৬ inherited warning। Vitest ৬০৫ পাস, ০ fail, ১৩০ configured skip। ছয়টি integration file default test command-এ explicit isolated DB env ছাড়া skip হয়। Homework ও Flash-এর আলাদা DB run উপরে আছে। Production-এর ১,৯৩২টি file ও manifests-এ সাতটি study/fixture marker-এর match ০, guest/authenticated dev route ১২/১২ HTTP ৪০৪ এবং Phase 05-এর ৭৬টি evidence hash মিলে গেছে। [Types](../.data/student-v4-phase6/types.log) · [Lint](../.data/student-v4-phase6/lint.log) · [Vitest](../.data/student-v4-phase6/unit-final.log) · [Build](../.data/student-v4-phase6/build.log) · [Bundle scan](../.data/student-v4-phase6/production-isolation.json)

## Design evaluation

- **Visual craftsmanship ১৩/১৫** · Due panel, clear steps ও compact feedback shared Atelier surface ব্যবহার করে। ৩৯০ px-এ photo controls পর্যন্ত একবার scroll প্রয়োজন।
- **Originality ও mathematical identity ৮/১০** · Worksheet illustration Homework-এর সঙ্গে সম্পর্কিত। বর্তমান shell এবং navigation পরিচিত থাকে।
- **Assignment hierarchy ৯/১০** · Mobile baseline-এর তুলনায় active assignment ও date আগে আসে। Other assignments agenda এবং submitted attempts history-তে।
- **Submission workflow ১৮/২০** · First confirmation-এর পর saved attempt, page, timer ও Final step এসেছে। Slow transfer, interrupted requests ও lost final response-এ একটিই saved attempt।
- **Photo interaction ৮/১০** · Portrait/landscape preview, replace/remove, progress এবং invalid file feedback verified। Native camera ও device decoder coverage বাকি।
- **Feedback ও history ৯/১০** · Awaiting state, real score ও comments, review/submission timestamps ও private links context-এর সঙ্গে। Older attempts একই existing assignment scope-এ।
- **Mobile responsiveness ৯/১০** · ৩০টি width/theme/palette check-এ horizontal overflow ০। Local Chromium landscape-এও reflow।
- **Accessibility ৮/১০** · Keyboard traversal, labels, focus, status/alert ও দুই theme-এর axe scan যাচাই হয়েছে। Native screen reader testing বাকি।
- **Performance ও motion ৪/৫** · নতুন package নেই। Preview local object URL; assignment countdown একটি featured row-তে। Reduced motion-এ loader animation বন্ধ। বাস্তব low-end device profile করা হয়নি।

**মোট ৮৬/১০০।** Authorization, private cache, official timing ও submission integrity আলাদা verification gate।

## Files ও Git

- পরিবর্তিত `app/student/homework/page.tsx`, `components/student/homework-live-timer.tsx`, `components/homework/homework-photo-upload.tsx`, `components/homework/homework-photo-upload.test.ts` এবং `server/homework.ts`। Server change শুধু existing `reviewedAt` read projection।
- নতুন `app/student/homework/homework-workspace.css` এবং এই রিপোর্ট। Canonical handover ও progress আপডেট হয়েছে। Browser studies, synthetic fixtures এবং evidence local ignored `.data/`-এ।
- কোনো file মুছিনি। Initial branch `main`, HEAD `81ef6cb4b3d5e38310aeb0161e3f11ede5898017`, staged/unstaged/untracked status clean ছিল। Phase 06-এর files working tree-তে আছে। [Before Git inventory](../.data/student-v4-phase6/git-before.txt) · [Final Git inventory](../.data/student-v4-phase6/git-final.txt)

## Local preview ও visual review

1. [Before, studies ও after gallery](../.data/student-v4-phase6/index.html) খুলুন। Screenshot-এ synthetic identity ও worksheet ব্যবহার হয়েছে।
2. Local QA app shell-এ `http://127.0.0.1:3541/student/homework` খুলুন। Server বন্ধ থাকলে repository root থেকে `node .data/homework-v4-dev.mjs --dev` চালান। এটি local `baseline-config.json`-এর isolated database এবং Phase 06 shadow checkout ব্যবহার করে। Synthetic Student `student@dashboard.invalid`, password `Dashboard-Local-QA-2026!`। First step-এর জন্য **Number bonds · Workbook 29**, waiting receipt-এর জন্য **Workbook deadline verification**, এবং teacher feedback-এর জন্য **Subtraction · Workbook 10** দেখুন।
3. Phone ও desktop-এ due time, active step, preview, upload receipt, history filters এবং teacher feedback দেখে visual approval দিন।

Local preview smoke check-এ ৩২০ px viewport-এ primary button scroll করে dock-এর বাইরে ব্যবহার করা গেছে। Teacher feedback এবং authorized photo link-ও খুলেছে। [Preview smoke](../.data/student-v4-phase6/preview-smoke.json)

**NOT VERIFIED।** Physical Android/iOS, native camera, screen reader, carrier network, low-end device performance এবং Linux x64 deployment runtime। Local production check-এ private Blob mock ব্যবহৃত হয়েছে। বাস্তব user photo, production database ও production Blob ব্যবহার করা হয়নি।
