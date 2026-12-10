# SwiftMath Student Homework — Mobile Phase 01.1

**তারিখ** ১০ ডিসেম্বর ২০২৬, ঢাকা

**Git** `main`, HEAD `c2b8e20`। Phase 01-এর staged পরিবর্তনের ওপর Phase 01.1 যাচাই করা হয়েছে।

**Release verdict — CONDITIONALLY READY**। Physical-device QA, private Blob staging এবং বর্তমান build-এর Linux x64 runtime verification pending।

## কী ঠিক হয়েছে

- **৩২০×৫৬৮ layout।** Phase 01-এ gallery button আর dock-এর ফাঁক ছিল প্রায় ২ px। Assignment card ও stepper-এর vertical spacing কমিয়ে প্রায় ২৫ px করা হয়েছে। CTA ৪৮ px উঁচু থাকে। ২০০% text-এ shared header title ও dock label অক্ষরে অক্ষরে ভেঙে Homework action ঢেকে দিচ্ছিল। Homework route-এ title এক লাইনে রাখা ও অল্প জায়গায় dock-কে অনুভূমিকভাবে scroll করার ব্যবস্থা করা হয়েছে। Page heading ও drawer-এ পূর্ণ লেখা পড়া যায়।
- **Photo হারানোর আগে সতর্কতা।** নির্বাচিত ছবি browser memory-তে থাকা অবস্থায় form-এর পাশে সতর্কতা থাকে। Browser অনুমতি দিলে refresh/tab close-এ native warning আসে। একই site-এর অন্য page-এ link চাপলে শিক্ষার্থী থেকে যাওয়ার সুযোগ পায়। Discard বা server confirmation-এর পরে warning সরে যায়। Mobile OS tab বন্ধ করে দিলে browser prompt দেখাবে কি না, সেটি device-এর ওপর নির্ভর করে।
- **Upload receipt recovery।** Reopen, foreground বা reconnect-এ আগের ticket-এর authenticated status আবার পড়া হয়। অনুরোধ ব্যর্থ হলে **Check saved upload** থেকে আবার চেষ্টা করা যায়। Pending ticket-এর storage transfer অসম্পূর্ণ থাকলে original photo পুনরায় বেছে নিতে হতে পারে। Recovery-তে browser একই ticket ব্যবহার করে এবং server-এর `completedSubmissionId` পেলেই saved দেখায়। কোনো image bytes browser storage-এ যোগ হয়নি।
- **Reconnect-এর root cause।** Production Chromium-এ reconnect-এর পর নতুন document request-এর initiator ছিল Serwist provider-এর `reloadOnOnline` callback। একই ফল Phase 01 ও প্রথম Phase 01.1 build-এ হয়েছে, এমনকি browser context-এ service worker block করলেও। Pending Homework form থাকলে reconnect-এর full-page reload বাদ যায়। Pending form না থাকলে reconnect reload আগের মতো চলে। [Phase 01 reproduction](../.data/homework-mobile-phase01-1/offline-phase01.json) · [Phase 01.1 pre-fix reproduction](../.data/homework-mobile-phase01-1/offline-current.json)
- **সংরক্ষিত workflow।** First/Final Photo, server timer, due time ও late rules, review, authorization এবং duplicate prevention একই server contracts দিয়ে চলে। Schema migration প্রয়োজন হয়নি। Crop, rotate ও blur detection স্থগিত রাখা হয়েছে। EXIF fixture-এ orientation বজায় ছিল এবং কম আলোতেই সূক্ষ্ম চিহ্ন পড়া কঠিন হয়েছে। এই evidence নতুন editing বা blur blocking যোগ করার পক্ষে যথেষ্ট নয়।

## পরিবর্তিত ফাইল

- [homework-workspace.css](../app/student/homework/homework-workspace.css) — compact spacing, recovery panel ও Homework mobile reflow।
- [homework-photo-upload.tsx](../components/homework/homework-photo-upload.tsx) — tab/link warning, status retry, foreground/reconnect lookup ও preview lifecycle।
- [homework-photo-upload.test.ts](../components/homework/homework-photo-upload.test.ts) — latest selection wins, warning remove/decline, reconnect receipt ও background lookup চলাকালে explicit retry।
- [pwa-shell.tsx](../components/pwa/pwa-shell.tsx) — pending Homework form-এর সময় reconnect reload স্থগিত থাকে। Service worker registration ও cache policy একই আছে।
- [check-homework-mobile-staging.mjs](../scripts/check-homework-mobile-staging.mjs) — অনুমোদিত staging host-এ synthetic private upload smoke। এই environment-এ বাস্তব Blob run pending।

## Browser ও accessibility evidence

- **Visual comparison।** একই active assignment-এর [৩২০ Dark আগে](../.data/homework-mobile-phase01-1/screens/before/after-active-320-dark.png), [পরে](../.data/homework-mobile-phase01-1/screens/after-active-320-dark.png), [৩৯০ preview](../.data/homework-mobile-phase01-1/screens/after-preview-390-light.png), [receipt retry](../.data/homework-mobile-phase01-1/screens/after-recovery-offline-390-light.png), [feedback](../.data/homework-mobile-phase01-1/screens/after-teacher-feedback-390-light.png) ও [empty state](../.data/homework-mobile-phase01-1/screens/after-empty-390-light.png)।
- **Responsive।** ২২টি light/dark viewport ও ১৫টি stress case। ৩২০/৩৬০/৩৯০, short viewport ও landscape-এ ১০০/১৫০/২০০% root text, দীর্ঘ title/institute name ও multiline feedback-এ document overflow শূন্য। CTA scroll করে পৌঁছানো যায়। CSS dock reservation-এ ১৪ px অতিরিক্ত inset simulate করা হয়েছে। [Matrix](../.data/homework-mobile-phase01-1/after.json) · [Stress checks](../.data/homework-mobile-phase01-1/stress.json) · [২০০% forced colors](../.data/homework-mobile-phase01-1/screens/after-forced-colors-320.png)
- **Camera ও gallery।** Chromium browser-এর file chooser-এ rear-camera hint, cancel, gallery fallback, invalid/oversize file, preview, retake ও remove exercise করা হয়েছে। Unit test-এ দ্বিতীয় selection আগের asynchronous validation-কে ছাড়িয়ে গেলেও সঠিক ছবি থাকে। JPEG, PNG, WebP ও EXIF orientation compression benchmark-এ আছে। HEIC/HEIF-এর server/byte validation এবং unreadable browser preview fallback test আছে। আসল iPhone/Android camera codec, permission denied/unavailable ও picker screens pending।
- **Accessibility।** ৩৯০ Light ও Dark-এর দুইটি axe scan-এ শূন্য violation। Keyboard দিয়ে Workbook page থেকে gallery-তে focus ও Enter-এ chooser launch, forced colors, progress/alert/confirmed success states এবং private viewer-এর Back close ও focus restoration exercise হয়েছে। axe results browser-level evidence। Android TalkBack এবং iOS VoiceOver-এ confirmation, live announcement ও viewer focus trap হাতে পরীক্ষা বাকি। [Matrix](../.data/homework-mobile-phase01-1/after.json) · [Review browser run](../.data/homework-mobile-phase01-1/resume-final.json)

## Upload ও private viewer evidence

- **Production-build reconnect।** Offline থাকা অবস্থায় Submit আটকে যায়। Online হওয়ার পর নির্বাচিত preview ও filename থাকে, document reload বা upload POST হয় না। **Remove photo**-এর পর একই offline/online পরীক্ষায় normal document reload হয়। [Before/after browser evidence](../.data/homework-mobile-phase01-1/offline-final.log)
- **Browser + local private storage।** First Photo-তে repeated click একটি transfer করে এবং reload-এর পর একই server start time থাকে। Corrupt photo server reject করে। Final transfer fault-এর পরে page reload, receipt GET-তে 503, reconnect-এ আবার receipt, file reselect এবং একই ticket দিয়ে finalize সফল। ইচ্ছাকৃতভাবে হারানো finalize response GET-তে উদ্ধার হয়েছে। Isolated PostgreSQL-এ একটি late submission এবং মূল প্রথম ছবির attempt ID রয়েছে। Teacher private photo খুলে ৯/১০ এবং comment save করেছেন। Student একই feedback পেয়েছে। অন্য Student-এর photo request 404 এবং owner response `no-store`। [First Photo ও rejection](../.data/homework-mobile-phase01-1/flows-final.log) · [Final/review outcome](../.data/homework-mobile-phase01-1/resume-final.json)

## Readability benchmark

Ramanujan-এর দুটি public-domain archival manuscript, সেগুলো থেকে তৈরি pencil-contrast, কম আলো, tilt ও high-resolution variants, এবং synthetic abacus worksheet/EXIF fixture ব্যবহার করেছি। Actual pencil camera capture, শিশুর private photo ও production images এই sample set-এ নেই। [Master theorem archive](https://commons.wikimedia.org/wiki/File:Ramanujan%27s_%22Master_Theorem%22_page.jpg) · [Number series archive](https://commons.wikimedia.org/wiki/File:Ramanujan_Notebook_1_Chapter_8_on_1234_series.jpg)

Contact sheet-এর একই অঞ্চল আগে ও পরে দেখে integrals, superscripts, minus sign, fraction bar ও ছোট digit মিলিয়েছি। Small-symbol scan-এর grain কমেছে। Low-light ও low-contrast variant-এ দুই ছবিতেই সূক্ষ্ম stroke পড়তে বেশি সময় লাগে। Tilted WebP-তে বেশি সাশ্রয় না থাকায় একই bytes রাখা হয়। Opt-in বন্ধে আটটি file-ই byte-for-byte একই ছিল। [Contact sheet](../.data/homework-mobile-phase01-1/samples/detail-original-left.png)

- **Archival ink** 225,324 → 147,043 bytes, 450×588 অপরিবর্তিত, median 140 ms।
- **Small dense symbols** 36,194 → 19,846 bytes, 450×120 অপরিবর্তিত, 46 ms।
- **Pencil-contrast simulation** 2,072,654 → 716,340 bytes, 3000×3920 → 1837×2400, 738 ms।
- **Low light simulation** 1,844,423 → 667,611 bytes, 3000×3920 → 1837×2400, 470 ms।
- **Tilted WebP** 128,114 → 128,114 bytes, 490×618 অপরিবর্তিত, 55 ms।
- **High-resolution simulation** 4,376,803 → 908,521 bytes, 4200×5488 → 1837×2400, 1,093 ms।
- **Synthetic worksheet** 787,713 → 109,628 bytes, 3600×3877 → 2229×2400, 411 ms।
- **EXIF rotation** 174,677 → 106,311 bytes, browser-oriented 2692×2500 → 2400×2229, 393 ms।

সর্বোচ্চ input bitmap-এর আনুমানিক RGBA 87.9 MiB। Canvas, encoded bytes ও process overhead অতিরিক্ত। এ মাপ peak memory বা low-end phone latency বোঝায় না। Browser bitmap release ও replaced preview-এর object URL cleanup source-এ আছে। একই opt-in algorithm রাখা হয়েছে। [Benchmark JSON](../.data/homework-mobile-phase01-1/samples/benchmark.json)

## Automated regression ও ১৩০টি skip

- **ESLint** ০ error, আগের ৬টি warning। Homework ও PWA targeted regression ৩৭/৩৭। Full suite-এ ৬২৬ pass, ১৩০ configured skip, ০ fail। VM boot-এর সঙ্গে চলা প্রথম full run-এ HEIC test তার ৫ সেকেন্ডের timeout ছুঁয়েছিল। Worker সংখ্যা কমিয়ে একই assertions ও timeout-সহ rerun পাস করেছে। [Lint](../.data/homework-mobile-phase01-1/lint.log) · [Reconnect regression](../.data/homework-mobile-phase01-1/reconnect-regression.log) · [Full suite](../.data/homework-mobile-phase01-1/unit-final.log) · [Timeout evidence](../.data/homework-mobile-phase01-1/unit-with-linux-guest-timeout.log)
- **Windows production build ও TypeScript** pass। Worker memory pressure-এ আগের Serwist prerender retry ব্যর্থ হয়েছিল। একই source-এ local build process-কে দুই worker দিয়ে পুরো build পাস করেছে। PWA HTTP smoke-এ manifest, service worker ও login entry সাড়া দিয়েছে। [Build](../.data/homework-mobile-phase01-1/build.log) · [PWA smoke](../.data/homework-mobile-phase01-1/pwa.log)
- **Isolated PostgreSQL** ১৩০/১৩০ pass, ছয়টি suite-এর read-only source fingerprint একই। সব ১৩০ skip environment-dependent integration। Default run-এ isolated DB URL অনুপস্থিত বলে skips থাকে। আলাদা database runner দিয়ে সম্পূর্ণ coverage চালানো হয়েছে। এর ৩১টি Homework-related এবং ৯৯টি cross-module regression। কোনোটিই platform-specific বা known failing test হিসেবে বন্ধ ছিল না।
  - Homework direct uploads ৩১ — expiration, unauthorized access, late deadline, race/idempotency, storage errors, আগের submissions। [Log](../.data/homework-mobile-phase01-1/db-homework-uploads.log)
  - Class Performance ১৫, Flash Anzan ৪৭, Group Assignments ২২, Reports ১২, Student Practice ৩। [Class Performance](../.data/homework-mobile-phase01-1/db-class-performance.log) · [Flash Anzan](../.data/homework-mobile-phase01-1/db-flash-anzan.log) · [Assignments](../.data/homework-mobile-phase01-1/db-group-assignments.log) · [Reports](../.data/homework-mobile-phase01-1/db-reports.log) · [Practice](../.data/homework-mobile-phase01-1/db-student-practice.log)
- **Linux x64 Sharp** ওই ১৩০-এর অংশ নয়। Windows production build-এ platform guard check skip করে। আলাদা QEMU overlay-তে প্রথম দুই launch memory allocation-এ থেমেছিল। পরের VirtIO retry-তে Ubuntu login prompt পর্যন্ত boot হয়েছে, তবে guest SSH দিয়ে current checkout build/trace যাচাই সম্পন্ন হয়নি। [Launch error](../.data/homework-mobile-phase01-1/linux-qemu-error.log) · [VirtIO boot](../.data/homework-mobile-phase01-1/linux-virtio-serial.log) · [SSH probes](../.data/homework-mobile-phase01-1/linux-final-ssh.log)

## স্থানীয় performance

Phase 01-এর মতো ৩৯০×৮৪৪ Chromium, ৪× CPU throttle, ১২৫ ms latency, ২.৫ Mbps download এবং একই synthetic account/assignment ব্যবহার করেছি। প্রতি build-এ একটি warm-up বাদ দিয়ে তিনটি navigation-এর median নিয়েছি। পুরোনো Phase 01 run-এ LCP ৪৯৬ ms ও TTFB ১৩৫ ms ছিল। প্রথম paired run-এ Phase 01 → 01.1 LCP ৪৫২ → ৬২৪ ms ও TTFB ১৫০ → ১৬২ ms। VM বন্ধ করে পুনরায় চালালে LCP ১,০২৮ → ৮৫৬ ms ও TTFB ১২৯ → ১৫১ ms। সব load-এ CLS ০। LCP-এর দিক দুই run-এ উল্টো ছিল, তাই স্থায়ী উন্নতি বা regression-এর সিদ্ধান্ত নেওয়া যায়নি। দুই paired run-এই candidate-এর TTFB বেশি ছিল। Production field performance pending। [Phase 01 baseline](../.data/homework-mobile-phase01-1/phase01-performance.json) · [প্রথম paired run](../.data/homework-mobile-phase01-1/performance-with-guest-boot.json) · [পুনরায় মাপা](../.data/homework-mobile-phase01-1/performance.json)

Initial JS gzip 126,632 → 127,485 bytes (+853)। Initial CSS gzip 34,293 → 34,477 bytes (+184)। Final build-এ Blob SDK আলাদা chunk-এ আছে এবং Homework initial client manifest-এ ওই chunk অনুপস্থিত। Real Blob staging-এ transfer চলাকালে SDK network load যাচাই বাকি। [Bundle](../.data/homework-mobile-phase01-1/bundle.json)

## Evidence-based score

- **Mobile-first layout ১৪ → ১৫ / ১৫।** Compact viewport-এ ২৪.৭ px clearance। ১৫টি extended reflow case-এ primary CTA scroll করে ব্যবহার করা যায়।
- **Premium visual design ১৩ → ১৩ / ১৫।** Phase 01-এর visual hierarchy বজায় রেখে spacing, recovery panel ও focus polish। Expanded text-এ dock scroll করতে হয়।
- **Information hierarchy ৯ → ৯ / ১০।** Active assignment ও photo actions আগে। Schedule, history ও teacher feedback পরে।
- **Camera ও photo ১৩ → ১৩ / ১৫।** Replacement/cancel, EXIF and benchmark coverage বেড়েছে। Physical picker এবং HEIC preview matrix বাকি।
- **Upload reliability ১৪ → ১৪ / ১৫।** Browser reconnect ও completion recovery-তে উন্নতি। Private Blob staging ছাড়া পুরো transfer path release-verified ধরা হয়নি।
- **Accessibility ৮ → ৯ / ১০।** ২০০% text, keyboard, forced colors, reduced motion, live status ও focus restoration evidence। Screen reader QA pending।
- **Performance ৮ → ৮ / ১০।** Initial route data ও compression performance locally মাপা হয়েছে। Production field এবং low-end peak memory evidence pending।
- **Native PWA ৩ → ৩ / ৫।** Browser, reconnect এবং local service worker smoke আছে। Installed-device evidence pending।
- **Code quality ৫ → ৫ / ৫।** Existing ticket endpoint, route CSS tokens ও server contracts reuse হয়েছে।

**মোট ৮৭ → ৮৯ / ১০০।** ৯৬–৯৮ target যাচাই হয়নি।

## Pending release checklist

1. **Android Chrome, installed PWA, iOS Safari, iOS Home Screen এবং low-end Android।** Synthetic page ব্যবহার করে camera অনুমতি allow/deny, camera unavailable, picker cancel, HEIC preview, keyboard show/hide, landscape ও gesture safe area যাচাই করুন। প্রথম ও শেষ ছবি দিয়ে screen lock/unlock, app background/foreground, Wi-Fi থেকে mobile data, refresh ও tab close-এ receipt দেখুন। Installed app update-এর পরে offline pages-এ private image cache না হওয়ার প্রমাণ রাখুন।
2. **TalkBack ও VoiceOver।** Camera/gallery label, selection-এর পরে focus, progress/error/saved announce, viewer Tab/focus trap, Close/Back এবং trigger-এ focus ফেরত hands-on যাচাই করুন। Large fonts এবং system contrast-এ text ও navigation পড়া যায় কি না দেখুন।
3. **Private Blob staging।** অনুমোদিত HTTPS origin, পৃথক PostgreSQL এবং private Blob store-এ synthetic assignment, একই institute-এর অন্য student এবং অন্য institute-এর student প্রস্তুত করুন। Staging-only credentials terminal environment-এ দিন। `HOMEWORK_QA_URL`, `HOMEWORK_QA_STAGING_HOST`, `HOMEWORK_QA_WRITE=synthetic-only`, `HOMEWORK_QA_PLAYWRIGHT` (absolute path), প্রয়োজনে `HOMEWORK_QA_CHROME`, `HOMEWORK_QA_PAGE`, `HOMEWORK_QA_PHOTO` (synthetic PNG), এবং `HOMEWORK_QA_{STUDENT,PEER,OTHER_INSTITUTE}_{EMAIL,PASSWORD}` সেট করে `node scripts/check-homework-mobile-staging.mjs` চালান। Script First/Final, Blob transport, হারানো finalize response ও private photo authorization পরীক্ষা করে। এরপর DevTools-এ SDK chunk শুধু upload-এর সময় আসে কি না, token/storage request fail করে retry, expired ticket, duplicate prevention এবং Teacher approve → Student feedback নিজে যাচাই করুন। Photo URL, cookie, token ও student identifier evidence থেকে বাদ দিন।
4. **Linux x64 ও performance।** Isolated Linux x64 runner-এ `npm ci`, `npm run build` এবং isolated service চালিয়ে native decoder/trace verify করুন। Staging device runs-এ slow-network upload ও memory pressure profile সংগ্রহ করুন। Production 75th-percentile LCP/INP/CLS এবং low-end device evidence pending।
