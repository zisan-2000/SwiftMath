# SwiftMath V6 · Phase 01.1

## ফলাফল

Student Home `/student`-এ **Premium Mathematics** ভিত্তি হিসেবে ব্যবহার করেছি। Serif greeting, abacus-এর দাগ থেকে নেওয়া Practice panel, এবং সমতল Homework list মূল কাজগুলোকে আলাদা করে চেনায়। Playful Learning থেকে Bead-এর পাঁচটি অভিব্যক্তি ও Adventure থেকে milestone rail এসেছে। ৩৯০×৮৪৪ px fixture-এ Practice বাটন, Homework এবং Daily Mission প্রথম screen-এ দেখা যায়। [Before/after gallery](../.data/student-v6-polish/index.html)

## Browser visual audit

- Phase 01-এর ৩৯০ px preview-তে প্রধান action ও Homework যথেষ্ট ওপরে ছিল। Greeting থেকে নিচের সব section-এ প্রায় একই রকম rounded outline থাকায় mission, records ও achievement আলাদা কাজের জায়গা হিসেবে কম বোঝা যেত।
- Bead-এর আগের মুখে অল্প কয়েকটি state দৃশ্যমান ছিল। টিপ খোলার পরে ছোট প্রতিক্রিয়া যোগ করার সুযোগ ছিল। Achievement-এর text count দেখা গেলেও কোন badges earned তা জানতে পুরো section খুলতে হতো।
- নিচের tray-এ current tab আগে থেকেই চিহ্নিত ছিল। Phase 01.1-এ Home tab-এর mark ও press feedback একটু স্পষ্ট করা হয়েছে। Route, feature visibility, keyboard-aware behaviour ও safe-area handling বর্তমান dock থেকে আসে।

## তিনটি কার্যকর design study

একই স্থানীয় PostgreSQL data, authenticated Student, production-এর Dashboard component, Resume link এবং permission flow ব্যবহার করে তিনটি prototype চালিয়েছি। একটি local dev checkout-এ URL অনুযায়ী visual composition বদলেছে। ৩৯০ ও ১৪৪০ px, Light ও Dark-এ মোট ১২টি screenshots আছে। প্রতিটি variant-এ Bead, milestones, badge details এবং Resume Practice পরীক্ষা করেছি।

- **A · Playful Learning**। উষ্ণ greeting surface, lilac Practice panel, expressive tilted mascot ও সবুজ mission border। Mascot interaction দ্রুত চোখে পড়ে। Greeting ও urgent Homework-এর উষ্ণ surface পাশাপাশি attention চায়। ৩৯০ px-এ Resume top ২৯২ px। [Mobile Light](../.data/student-v6-polish/screens/playful-390-light.png) · [Mobile Dark](../.data/student-v6-polish/screens/playful-390-dark.png)
- **B · Premium Mathematics**। Serif greeting, অল্প geometric detail এবং table-এর মতো Homework rows। মূল action ও deadline পরপর পড়া যায়। ৩৯০ px-এ Resume top ২৮৯ px। এই composition-কে ভিত্তি বেছে নিয়েছি। [Mobile Light](../.data/student-v6-polish/screens/mathematics-390-light.png) · [Mobile Dark](../.data/student-v6-polish/screens/mathematics-390-dark.png)
- **C · Immersive Learning Adventure**। Dashed route, bolder practice surface এবং আলাদা milestone nodes। পথের ইঙ্গিত বোঝা যায়, তবে একাধিক section-এর পাশে rail রাখলে mobile content area কমে। সেই pattern শুধু Learning Path-এ নিয়েছি। ৩৯০ px-এ Resume top ২৮৯ px। [Mobile Light](../.data/student-v6-polish/screens/adventure-390-light.png) · [Mobile Dark](../.data/student-v6-polish/screens/adventure-390-dark.png)

Live concept routes ও theme/viewport selector gallery-তে আছে। Local study server চালু থাকলে sign-in করে প্রত্যেকটি ব্যবহার করা যায়। একই synthetic preview আবার চালু করতে workspace থেকে `node .data/student-v6-polish-study.mjs --dev` ব্যবহার করা যাবে। Production static/server output-এ study source-এর তিনটি marker পাওয়া যায়নি। [Gallery ও routes](../.data/student-v6-polish/index.html) · [Study checks](../.data/student-v6-polish/studies.json)

## Production implementation

- **Bead** · Greeting, thinking, encouraging, completed এবং level-up-এর নিজস্ব expression। ট্যাপ বা Enter-এ টিপ খুললে ছোট nod ও bead slide হয়। Saved completion বা level-up থাকলে interaction-এর সঙ্গে spark দেখা যায়। এই animation কোনো timer, auto-pop-up বা নতুন reward event ব্যবহার করে না।
- **Mission ও progress** · Pending mission-এর muted ring, completed mission-এর soft success surface এবং existing result link। Accuracy ring-এ বিদ্যমান সাপ্তাহিক aggregate। Phase 01-এর Dhaka day, saved attempt এবং ownership rules একই query থেকে আসে।
- **Learning Path ও achievements** · বর্তমান অবস্থার ৩-node preview, native milestone disclosure এবং earned/unearned badge shelf। অর্জিত badge-এর detail খুললে একবার ছোট scale feedback হয়। স্থায়ী badge unlock timestamp না থাকায় automatic “new badge” animation বা নতুন reward score দেখানো হয়নি।
- **Homework ও Exam** · Homework সমতল deadline list। Reviewed feedback ও statuses Phase 01-এর data থেকে আসে। Scheduled Exam উষ্ণ panel এবং একই authorized server action ব্যবহার করে।
- **Interaction** · Primary action-এর press feedback, native disclosure, clickable Bead, ছোট progress animation এবং Home dock-এর active outline। Reduced-motion setting সম্মান করা হয়েছে। Feedback visual রাখা হয়েছে। New client dependency নেই।

Phase 01.1 source changes `components/dashboard/student-dashboard.tsx`, `components/dashboard/learning-journey.tsx`, `components/student/student-badges-panel.tsx`, `components/student/v6/{bead-mascot.tsx,foundations.css,home.css}`। Server logic, schema ও authorization-এর Phase 01 implementation ব্যবহার হয়েছে।

## Visual, performance ও accessibility evidence

- ৩৯০ px Light build-এ Resume top **২৭৯ → ২৮৭ px**, Homework section top **৩৫২ → ৩৬০ px**, primary button **৪৮ px**। দৃশ্যমান milestone rail ও earned badge shelf যোগ হওয়ায় full page **১,৮৯৫ → ২,০২৬ px**। [Baseline](../.data/student-v6-polish/baseline.json) · [Selected build](../.data/student-v6-polish/release.json)
- একই Windows host-এর ৩টি localhost navigation-এ median LCP **২৪৮ → ১৬৪ ms**, median TTFB **৪৫ → ২০ ms**, observed CLS দুই build-এই **০**। Sample ছোট এবং runtime warm-up ভিন্ন হতে পারে। এটি production speed improvement বা field Core Web Vitals-এর প্রমাণ নয়।
- Deduplicated gzip entry chunks-এ JS **১১৮,৪৪৮ → ১১৮,৪৭২ bytes**, CSS **৩৫,৯০৬ → ৩৬,৬৯৮ bytes**। এটি manifest-ভিত্তিক size, browser transfer নয়। [Bundle evidence](../.data/student-v6-polish/bundle.json)
- ৩২০–১৯২০ px-এর ১১টি width, দুই theme-এ **২২টি case**, সঙ্গে **৮৪৪×৩৯০ landscape**। Document overflow ও browser exception পাওয়া যায়নি। তিনটি study, baseline ও production-এর ৩৯০ px Light/Dark axe scans-এ **০ violation**। Keyboard disclosure ও reduced-motion বাছাই যাচাই হয়েছে। [Browser results](../.data/student-v6-polish/release.json)

## Test ও interaction recordings

- **PASS** · Windows production build ও তার TypeScript check, changed-file ESLint, focused Vitest **২৪/২৪**। Phase 01-এর full-suite counts Phase 01.1-এর result হিসেবে গণনা করা হয়নি। [Build](../.data/student-v6-polish/build.log) · [Focused tests](../.data/student-v6-polish/vitest.log)
- **PASS** · Resume, Homework route, Bead ও badge controls, এবং production build-এ নতুন Standard Practice submission থেকে PostgreSQL-এর saved result। Mission **০/১ → ১/১** এবং Review link সেই attempt খুলেছে। প্রথম matrix run-এ text selector নতুন rail-এর “First pass” এবং badge heading দুটোকে match করেছিল। Heading-specific locator দিয়ে পুনঃপরীক্ষা পাস। [Recording checks](../.data/student-v6-polish/recording-checks.json) · [Initial matrix log](../.data/student-v6-polish/browser-initial.log)
- **PASS** · Notifications, offline reconnect, reduced motion, scroll শেষে dock clearance, Scheduled Exam Start ও একই PostgreSQL attempt Resume। Navigation-এর সময় Next.js-এর hidden streamed nodes-ও প্রথম test locator-এ এসেছিল। Reduced motion ও dock clearance-এর final check visible widget-এ করা হয়েছে। [Regression result](../.data/student-v6-polish/regression.json) · [Exam screenshot](../.data/student-v6-polish/screens/release-exam-390.png)
- **Recordings** · ৩৯০×৮৪৪ px-এর দুটি WebM Chrome-এ load ও playback metadata যাচাই হয়েছে। [Learning Home · Bead, milestones, badges, Homework ও Resume](../.data/student-v6-polish/recordings/learning-home.webm) · [Daily Mission · Start, Submit ও saved Results](../.data/student-v6-polish/recordings/daily-mission.webm) · [Gallery check](../.data/student-v6-polish/gallery-check.log)

## Acceptance ও বাকি যাচাই

Visual hierarchy, identity ও interaction নিয়ে উপরের screenshots এবং browser evidence আছে। বিভিন্ন বয়সের বাস্তব শিক্ষার্থী দিয়ে session আয়োজন করা যায়নি। কোনো student feedback কল্পনা করা হয়নি। Engagement বা emotional impact score, real-device one-handed use, physical Android/iOS, screen reader, field INP ও 60 FPS certification এখনও unverified। তাই ৯৭–৯৮/১০০ acceptance score দেওয়া হয়নি। Before/after ও recording দিয়ে stakeholder visual review করা যাবে। Phase 02 এবং production rollout review-এর অপেক্ষায়।
