# SwiftMath V4 · Phase 03 Practice Center

`/student/practice`-এ বর্তমান level, Standard Practice ও তার শর্ত এক জায়গায় দেখা যায়। কোনো attempt অসমাপ্ত থাকলে ওপরে সেই attempt-এর Resume action দেখা যায়। Challenge, Review, progression ও আগের results-এর জন্য আলাদা section আছে।

- **Local preview** · `npm run dev` চালিয়ে Student হিসেবে sign in করুন। [http://localhost:3000/student/practice](http://localhost:3000/student/practice)
- **Visual review** · [Browser screenshot gallery](../.data/student-v4-phase3/index.html)
- **Development studies** · [Training Studio](http://localhost:3000/dev/design-system/student-v4/practice?direction=studio) · [Skill Progression](http://localhost:3000/dev/design-system/student-v4/practice?direction=progression) · [Focused Workspace](http://localhost:3000/dev/design-system/student-v4/practice?direction=workspace)

Phase 02-এর screenshot ও রিপোর্ট দেখে ব্যবহারকারীর Phase 03-এ ফেরার নির্দেশ অনুযায়ী এই কাজ করেছি। Phase 04-এর জন্য আগে নেওয়া baseline আলাদা আছে। [Phase 02 রিপোর্ট](STUDENT_V4_PHASE_02_DASHBOARD_REPORT_BN.md) · [Phase 04 baseline](../.data/student-v4-phase4/index.html)

## আগের Practice Center

Authenticated synthetic Student দিয়ে ৩৯০, ৭৬৮ ও ১৪৪০ px-এ Light ও Dark capture নেওয়া হয়েছে। পুরোনো page-এ level নাম ও প্রশ্নের সংখ্যা পড়া যেত। Mobile-এ level, বড় illustration এবং প্রথম card-এর পর Start Practice প্রায় ৫০৭ px নিচে ছিল। Standard Practice ও দুই alternative mode-এর উদ্দেশ্য আলাদা হলেও Challenge ও Review একই secondary panel-এর দুই অংশে ছিল।

Unfinished Review থাকলেও নতুন mode-এর start buttons দেখা যেত। Resume link খুঁজতে Recent Attempts পর্যন্ত যেতে হতো। History-তে কিছু mode দুবার লেখা ছিল। Expired attempt-এর আলাদা status label ছিল না। ৩৯০ px-এ baseline axe scan-এ দুই theme-এই ০ violation ছিল। [Mobile](../.data/student-v4-phase3/before/practice-dark-390.png) · [Active Review](../.data/student-v4-phase3/before/active-review.png) · [Baseline measurements](../.data/student-v4-phase3/before.json)

## তিনটি composition study

1. **Mathematics Training Studio** · বর্তমান level ও মূল action একটি editorial feature-এর শুরুতে, abacus artwork পাশে। Mobile capture-এ Standard Practice সবচেয়ে দ্রুত খুঁজে পাওয়া গেছে। [Desktop](../.data/student-v4-phase3/studies/studio-1440.png) · [Mobile](../.data/student-v4-phase3/studies/studio-390.png)
2. **Skill Progression Arena** · milestone trail ওপরে থাকায় শেখার ধাপ বোঝা যায়। Mobile-এ একই কারণে Start Practice আরও নিচে যায়। [Desktop](../.data/student-v4-phase3/studies/progression-1440.png) · [Mobile](../.data/student-v4-phase3/studies/progression-390.png)
3. **Focused Training Workspace** · requirements, action ও history ঘন layout-এ দেখা যায়। ছোট screen-এ requirements-এর আলাদা panel-এর পর action আসে। [Desktop](../.data/student-v4-phase3/studies/workspace-1440.png) · [Mobile](../.data/student-v4-phase3/studies/workspace-390.png)

Training Studio-র মূল feature বেছে নিয়েছি। Progression Arena থেকে শর্ত ব্যাখ্যার অংশ ও Focused Workspace থেকে compact history row নিয়েছি। Mobile-এ artwork সরিয়ে action ও requirements কাছাকাছি রাখা হয়েছে। Review-এর mint surface ও বাম দিকের copy এবং Challenge-এর timer facts দুই mode-কে আলাদা করে।

## Section, component ও data

- **Training context** · `TrainingIdentity` বর্তমান Academic Level ও practice level-এর নাম Student profile থেকে দেখায়। Standard-এর question count ও pass target assigned level থেকে আসে। কার্যকর timer `resolveStudentPracticeTimeLimit` দিয়ে নির্ধারিত হয়। Group override কার্যকর হলে `Group timer` label দেখা যায়।
- **Standard, Challenge ও Review** · `TrainingModes` একই form-এ তিনটি mode submit করে। Standard-এর সময় ও pass target level rules অনুসরণ করে। Challenge-এর timer ও accuracy threshold বিদ্যমান helper থেকে আসে। Review untimed, তবে level-এর বিদ্যমান pass target দেখায়। Challenge ও Review level-up দেয় না।
- **Pending ও error** · `PracticeCenterSubmit` React-এর form pending state ব্যবহার করে। Submit চলাকালে তিনটি button-ই disabled এবং নির্বাচিত action-এর অবস্থা ঘোষণা হয়। Bank ও prerequisite failure আগের redirect marker থেকে আসে। Unexpected start failure-এ retry করার বার্তা দেখা যায়।
- **Resume** · `ResumeTraining` history-র দশটি record-এর বাইরে থাকা attempt-ও বিদ্যমান `getStudentInProgressSession` থেকে খুঁজে পায়। Standard, Challenge, Review ও Scheduled Exam-এর Resume link আগের detail route-এই যায়। Timed attempt-এ saved deadline ঢাকার সময়ে দেখায়। সময় পেরিয়ে গেলে attempt খুলে তার শেষ ফল সংরক্ষণের flow শুরু করা যায়।
- **Unavailable** · `UnavailableTraining` assignment, prerequisite ও effective start permission অনুযায়ী পরের করণীয় জানায়। Start action তার আসল authorization এবং eligibility নিজেই যাচাই করে।
- **Progression** · Standard Practice-এর আসল timed-pass rule বুঝিয়ে বলা হয়েছে। সাম্প্রতিক history-তে আগের অন্য level-এর pass থাকলে সেই level-এর নাম দেখা যায়।
- **History** · `AttemptHistory` আগের query-র সর্বোচ্চ দশটি record ও একই links ব্যবহার করে। Mode, level, Dhaka date/time, accuracy, Passed, Not passed, Time expired, In progress এবং level-up text প্রয়োজন অনুযায়ী দেখায়।

## পরিবর্তিত ফাইল

- `app/student/practice/page.tsx` · read-only data composition ও action availability।
- `app/student/practice/actions.ts` · অপ্রত্যাশিত start failure থেকে Practice Center-এ ফিরে feedback দেখানোর marker।
- `components/student/practice-center.tsx`, `practice-center.css` ও `practice-center-submit.tsx` · training layout, responsive history, resume ও pending states।
- `app/student/practice/page.test.ts` · effective settings, mode form, Resume, permission, locked level, expired attempt ও error feedback।
- `app/dev/design-system/student-v4/practice/page.dev.tsx` ও `practice-study.css` · তিনটি development-only composition।
- এই রিপোর্ট ও `.data/student-v4-phase3/` · screenshots, browser evidence ও স্থানীয় build logs।

## Screenshot ও যাচাই

- **Desktop ১৪৪০ px** · [আগে](../.data/student-v4-phase3/before/practice-light-1440.png) · [Light](../.data/student-v4-phase3/after/practice-light-1440.png) · [Dark](../.data/student-v4-phase3/after/practice-dark-1440.png)
- **Tablet ৭৬৮ px** · [আগে](../.data/student-v4-phase3/before/practice-light-768.png) · [Light](../.data/student-v4-phase3/after/practice-light-768.png) · [Dark](../.data/student-v4-phase3/after/practice-dark-768.png)
- **Mobile ৩৯০ px** · [আগে](../.data/student-v4-phase3/before/practice-dark-390.png) · [Light](../.data/student-v4-phase3/after/practice-light-390.png) · [Dark](../.data/student-v4-phase3/after/practice-dark-390.png)

- **Responsive** · ৩২০, ৩৭৫, ৩৯০, ৪৩০, ৭৬৮, ১০২৪, ১২৮০, ১৪৪০ এবং ১৯২০ px-এ Light ও Dark মিলিয়ে ১৮টি layout পরীক্ষা হয়েছে। Horizontal overflow ছিল ০। ৩২০ px-এ dock প্রায় ৭০.৫ px এবং bottom padding ৮৩.২ px। Action target কমপক্ষে ৪৪ px। Landscape ৮৪৪×৩৯০ ও Chromium-এ ২০০% CSS zoom reflow-ও পরীক্ষা হয়েছে।
- **Interaction** · Standard → Challenge → Review Tab order, visible focus, reduced motion ও pending status দেখা হয়েছে। Authenticated duplicate-click পরীক্ষায় একটি POST ও একটি attempt তৈরি হয়েছে। একই attempt-এ ফিরে draft ও original deadline মিলে গেছে।
- **Toolchain** · `npx tsc --noEmit` ও স্থানীয় Windows production build সফল। ESLint-এ ০ error ও আগের ৬ warning। `npm test -- --maxWorkers=2`-এ ৫৮৯ pass, ০ fail, ১২২টি configured skip। Windows-এ Linux Sharp trace check skip হয়েছে। [Vitest log](../.data/student-v4-phase3/tests.log) · [ESLint log](../.data/student-v4-phase3/lint.log) · [Build log](../.data/student-v4-phase3/build.log)

- **Practice Center browser scenarios** · ৭টি scenario পাস। এর মধ্যে তিন mode-এ Start ও Resume, result links, unassigned ও locked অবস্থায় start control সরানো, start permission deny, অন্য Student-এর attempt থেকে access deny, question-bank failure, loading এবং ৩৫টি synthetic history record দিয়েও দশটির limit যাচাই হয়েছে। ৭৫ সেকেন্ড group override-এ Challenge-এর ৫৬ সেকেন্ড দেখিয়েছে। [Practice Center browser results](../.data/student-v4-phase3/browser-results.json)
- **Assessment regression** · আলাদা synthetic database-এ ১২টি scenario পাস। Concurrent Exam start-এ একটিই attempt। Response হারালে saved Results আসে, network failure-এ draft থেকে retry করা যায়, এবং concurrent submissions-এ দুই tab একই persisted score দেখায়। Grace window-এর দুই পাশে auto-submit যথাক্রমে Completed ও Expired হয়েছে। Standard progression, Challenge ও Review-এর level-up policy, এবং Flash Anzan playback ও saved result-ও পরীক্ষা করা হয়েছে। [Assessment regression](../.data/student-v4-phase3/regression/browser-results.json)
- **Production build smoke** · ১১টি Student destination ও ৬টি staff view HTTP ২০০। Practice Center-এর নতুন markup কেবল `/student/practice`-এ পাওয়া গেছে। Workbench, Dashboard study ও Practice Center study signed-in Student এবং guest উভয়ের জন্য HTTP ৪০৪। [Production smoke results](../.data/student-v4-phase3/production-smoke.json)
- **Visual evidence** · গ্যালারিতে ৪৬টি browser capture আছে। ৩৯০ px Chromium-এ gallery reflow ও full screenshot link কাজ করেছে। [Gallery](../.data/student-v4-phase3/index.html)

- **Accessibility** · নির্বাচিত WCAG 2.2 AA axe checks-এর ২৩টি scan-এ ০ violation। এর মধ্যে ৩২০, ৩৯০, ৭৬৮ ও ১৪৪০ px, locked ও unassigned views, exam resume এবং ছয়টি institute palette-এর দুই theme আছে। Keyboard focus, headings ও text labels-এর evidence browser results-এ আছে। [Axe ও viewport evidence](../.data/student-v4-phase3/browser-results.json)

## Design quality

- **Visual craftsmanship · ১৩/১৫** · Desktop-এ Standard-এর আবহ ও metrics এক feature-এ, alternative mode ও history-এর treatment আলাদা।
- **Originality ও mathematical identity · ১৩/১৫** · V4 abacus rail, mathematical dot grid এবং Geist Mono সংখ্যাগুলোকে কেন্দ্র করে training surface তৈরি করেছে।
- **Information hierarchy · ১৪/১৫** · ৩৯০ px mobile-এ Standard action আগের y=৫০৭ px থেকে প্রায় y=৩০৬ px-এ এসেছে। Unfinished state-এ Resume ওপরে।
- **Mode differentiation · ১৩/১৫** · Standard-এর requirements আলাদা band-এ, Challenge-এর timed stats পাশাপাশি, Review-তে untimed copy ও book detail।
- **Typography ও spacing · ৯/১০** · Level title, action ও supporting copy-র scale আলাদা। দীর্ঘ বাংলা ও ইংরেজি level নাম wrap করে।
- **Responsive experience · ৯/১০** · Mobile action artwork-এর আগে, attempt history দুই সারিতে, আর dock-এর জন্য আলাদা bottom clearance আছে।
- **Accessibility · ৮/১০** · Text status, keyboard focus, touch targets, semantic headings ও axe evidence আছে। Physical assistive-technology পরীক্ষা বাকি।
- **Interaction quality · ৪/৫** · Pending state তিনটি mode একসঙ্গে lock করে। Start failure-এ page থেকেই retry করা যায়।
- **Performance · ৪/৫** · Server-rendered view, bounded history এবং lightweight SVG। Low-end device timing নেওয়া হয়নি।

**মোট · ৮৭/১০০।**

## যাচাইয়ের সীমা

- Physical Android/iOS, screen reader ও low-end device performance **NOT VERIFIED**। Screenshot ও zoom simulation স্থানীয় Chromium-এ করা হয়েছে।
- একই Practice Center form-এ rapid repeat click-এর জন্য pending guard আছে। আলাদা tab থেকে Standard, Challenge বা Review start-এর জন্য কোনো নতুন server lock যোগ করা হয়নি। Scheduled Exam-এর existing one-attempt rule ও concurrent submit যাচাইয়ের ফল browser report-এ আছে।
- Phase 03-এর visual approval বাকি। Phase 04 redesign ও production deployment এই ধাপের বাইরে।
