# SwiftMath V4 · Phase 05.2 final fix

## Network loss ও qualification

Phase 05.1-এর acceptance test-এ শিক্ষার্থী প্রথম প্রশ্নের উত্তর lock করার পর offline হয়েছিল। দ্বিতীয় sequence পৌঁছায়নি। Deadline পার হওয়ার পরে result read আগে পৌঁছালে server ৫০% score-এ `COMPLETED` ও `qualified=true` save করেছিল। [Before-fix browser trace](../.data/student-v4-phase5/acceptance/loss-followup.json)

নতুন flow-তে server সময়মতো sequence পাঠানোর সময় Student, institute, attempt ও round-এর সঙ্গে বাঁধা signed token দেয়। Player round-এর সব term render করার পরে পরের state request-এ সেই round-এর acknowledgement দেয়। Server official answer window শুরু হওয়ার আগে acknowledgement গ্রহণ করে না। Deadline-এর আগে পাওয়া acknowledgement বিদ্যমান append-only Flash event table-এ একবার লেখা হয়। আলাদা schema বা migration লাগেনি। [Student Player](../components/flash-anzan/flash-student-player.tsx) · [Server, expiry ও finalization](../server/flash-anzan.ts)

Expiry read, পরবর্তী Start বা concurrent request একই locked finalization ব্যবহার করে। সব round-এর acknowledgement থাকলে score ও qualification আগের গণনায় হয়। কোনো round-এর acknowledgement অনুপস্থিত হলে `INTERRUPTED` হয়, তাই promotion হয় না। যে round দেখা হয়েছে কিন্তু উত্তর দেওয়া হয়নি, সেটির acknowledgement থাকায় blank answer আগের মতো গণনা হয়। Locked answer, score, deadline ও attempt allowance-এর হিসাব একই থাকে। Historical terminal attempts পুনরায় grade করা হয়নি। এখনো `IN_PROGRESS` থাকা পুরোনো client-এর attempt-এ acknowledgement অনুপস্থিত থাকলে সেটি expiry-তে interrupt হতে পারে। সরাসরি browser pixel দেখা server প্রমাণ করতে পারে না। Signed token ও সময়মতো acknowledgement দিয়ে server অনুমোদিত payload পাওয়া ও normal Player-এর reporting যাচাই করে।

## Sequence preload fairness

**Approval প্রয়োজন।** `END` mode-এর ০ ms gap-এ আগের answer close ও পরের round-এর first term একই সময়ে শুরু হয়। আগের answer window খোলা অবস্থায় terms ছাড়লে সেগুলো browser network response থেকে পড়া যায়। Answer close-এর পরে server terms ছাড়লে network latency-র কারণে প্রথম term-এর পুরো নির্ধারিত সময় নিশ্চিত হয় না। Client-side hiding ও encrypted payload-এর key আগে দেওয়া exposure আটকায় না। Key ঠিক boundary-তে ছাড়লেও তার network delivery delay থাকে। [Measured Phase 05.1 preload exposure](../.data/student-v4-phase5/acceptance/after-protocol.json)

প্রস্তাব হলো graded Flash transition-এ অনুমোদিত একটি সংক্ষিপ্ত delivery gap রাখা, আগের answer close হওয়ার পরেই পরের sequence ছাড়ার নিয়ম দুই delivery path-এ প্রয়োগ করা, এবং sequence পৌঁছাতে দেরি হলে বিদ্যমান interruption ব্যবহার করা। এতে কিছু zero-gap assessment-এর configuration বা timing policy বদলাবে। Phase 05.2-এ সেই পরিবর্তন করা হয়নি। বিদ্যমান playback, `END` ও `EACH` rules এবং Phase 05.1-এর ০ ms gap fix বহাল আছে।

Early answer lock-এর পরে sequence ছাড়া কিছু শিক্ষার্থীর ক্ষেত্রে কাজ করতে পারে। যারা শেষ মুহূর্তে উত্তর lock করেন বা valid blank রাখেন, তাঁদের ক্ষেত্রে এখনও delivery gap দরকার। শুধু sequence-এর প্রথম অংশ preload করলেও অবশিষ্ট terms-এর deadline বজায় রাখা network latency-র ওপর নির্ভর করবে এবং কিছু terms আগাম দেখা যাবে।

**PARTIAL · সর্বশেষ production build-এ সীমাবদ্ধতা পুনরায় নিশ্চিত।** `END` ০ ms gap-এ next sequence visual start-এর ৯৬৭ ms আগে inspect করা গেছে। `EACH` ৫০০ ms gap-এ ৯৪৫ ms আগে, অর্থাৎ আগের answer deadline-এর ৪৪৫ ms আগে inspect করা গেছে। দুই mode-এই sequence পাওয়ার পর আগের answer server গ্রহণ করেছে। Early ও non-adjacent requests, বদলানো client clock, cross-student এবং cross-institute access ও terminal replay checks পাস করেছে। Preload response-এ grading key ছিল না। [Phase 05.1 baseline](../.data/student-v4-phase5/acceptance/after-protocol.json) · [Phase 05.2 protocol trace](../.data/student-v4-phase5/phase052/after-protocol.json)

## পরিবর্তিত ফাইল

- `lib/flash-anzan.ts`, `app/flash-anzan/actions.ts` · Signed sequence token ও round acknowledgement-এর contract।
- `components/flash-anzan/flash-student-player.tsx` · Rendered term sequence গোনা, state request-এ acknowledgement পাঠানো এবং server-এর সময় অনুযায়ী early acknowledgement retry।
- `server/flash-anzan.ts` · Receipt authorization, একবার event write এবং locked finalization-এ completion check।
- `server/flash-anzan.integration.test.ts`, `scripts/test-flash-anzan-http.mjs` · Concurrent expiry, missing playback, valid blank, secure receipt এবং HTTP checks।
- এই রিপোর্ট, Phase 05.1 closeout, canonical handover এবং progress-এ findings ও evidence যোগ হয়েছে।

## যাচাই

- **PASS · TypeScript, ESLint ও local production build।** ESLint-এ ০ error ও আগের ৬ warning। Windows build-এ বিদ্যমান Linux Sharp trace gate skip হয়েছে। [TypeScript](../.data/student-v4-phase5/phase052/types.log) · [ESLint](../.data/student-v4-phase5/phase052/lint.log) · [Production build](../.data/student-v4-phase5/phase052/build.log)
- **PASS · Full configured Vitest।** ৬০৩ passed, ০ failed, ১২৮ configured skip। আগের baseline-এর তুলনায় দুইটি PostgreSQL regression যোগ হয়েছে এবং default unit run-এ সেগুলোও skip হয়। [Vitest log](../.data/student-v4-phase5/phase052/unit.log)
- **PASS · Isolated PostgreSQL।** ৪৫/৪৫। Concurrent expiry এবং result read-এ missing playback-সহ ৫০% score `INTERRUPTED` ও `qualified=false` হয়েছে, promotion তৈরি হয়নি। Playback সম্পূর্ণ রেখে blank answer-এ existing scoring ও qualifying behavior চলেছে। Duplicate acknowledgement, mismatched receipt এবং ownership যাচাই হয়েছে। Local source database read-only fingerprint মিলেছে। [PostgreSQL log](../.data/student-v4-phase5/phase052/db.log)
- **PASS · Before/after offline reproduction।** আগের build-এ deadline-এর পরে reconnect এবং result-first case-এ দ্বিতীয় round ছাড়াই `COMPLETED`, ৫০% ও `qualified=true` পাওয়া গিয়েছিল। নতুন build-এ deadline-এর আগে reconnect, deadline-এর পরে reconnect ও অন্য tab থেকে প্রথম result read তিনটিতেই দ্বিতীয় answer window বন্ধ ছিল। PostgreSQL-এ ৫০% score, `INTERRUPTED`, `qualified=false` ও একটি used attempt ছিল। Deadline-এর পরে দুই case-এ কোনো successful interrupt POST ছাড়াই server সঠিক ফল দিয়েছে। [Before](../.data/student-v4-phase5/acceptance/loss-followup.json) · [After](../.data/student-v4-phase5/phase052/loss-followup.json)
- **PASS · Flash production HTTP।** ৫৭/৫৭। Receipt delivery, stored acknowledgement, active answer-key privacy, tenant access ও terminal replay controls cover হয়েছে। Local source database fingerprint অপরিবর্তিত। [HTTP log](../.data/student-v4-phase5/phase052/http.log) · [Checks](../.data/flash-http-1796541307269/results.json)
- **PASS · Authenticated Chromium Flash matrix।** ৯/৯। `END` ও `EACH`, ০ ms ও positive gap, ২০০ ms term pace, signed, zero ও valid blank answer, ৩× CPU throttling, simulated latency এবং withheld sequence যাচাই হয়েছে। Withheld sequence-এ দ্বিতীয় answer window খোলেনি। [Browser trace](../.data/student-v4-phase5/phase052/after.json) · [Zero-gap দ্বিতীয় round](../.data/student-v4-phase5/phase052/after-zero-gap-round-two.png)
- **PASS · Previous-phase browser regression ও PWA।** ১২/১২ assessment flow এবং ৪/৪ layout/PWA checks। Scheduled Exam resume, deadline, realtime result reconciliation, lost response, concurrent tabs, Standard Practice, Challenge, Review, install/push prompt ও private offline cache যাচাই হয়েছে। ৫৪টি layout check-এ horizontal overflow পাওয়া যায়নি। [Assessment regressions](../.data/student-v4-phase5/phase052/regression/browser-results.json) · [Layout ও PWA](../.data/student-v4-phase5/phase052/final-layout-pwa.json)
- **PASS · Production bundle isolation।** ১,৯৩০ file ও চারটি manifest-এ ছয়টি synthetic marker-এর match ০। Guest ও authenticated Student-এর ১০টি design-study request-এ HTTP ৪০৪। আগের Phase 05-এর ৭৬টি artifact SHA-256 অপরিবর্তিত। [Bundle ও hash evidence](../.data/student-v4-phase5/phase052/isolation.json)

## Release status

পরীক্ষা ৬ ডিসেম্বর ২০২৬-এ local production build `9FARM8KlNPuMjIav5EitJ` ও isolated PostgreSQL-এ হয়েছে। Working tree `main`, HEAD `cae76e1cdb39203a393dbfbf554656a0ab954d78`, staged change ০। Physical Android/iOS, native screen reader, carrier network ও Linux verifier **NOT VERIFIED**। পূর্ণ offline অবস্থায় local interruption দেখা যায়। Server outcome নিশ্চিত করতে পরবর্তী request পৌঁছাতে হয়। Deadline-এর আগে acknowledgement পৌঁছাতে না পারলে পরের finalization-এ attempt `INTERRUPTED` হয়। [Git working-tree evidence](../.data/student-v4-phase5/phase052/git-final.txt)

Phase 05 technical acceptance-এর জন্য sequence fairness নিয়ে stakeholder সিদ্ধান্ত দরকার। Stakeholder visual approval-ও বাকি। Production database, historical results ও deployment-এ কাজ করা হয়নি।

**Phase 05.3 follow-up।** Stakeholder graded multi-round attempt-এর জন্য ১,০০০ ms minimum delivery gap অনুমোদন করেছেন। Sequence release fix ও পুনঃপরীক্ষার evidence নতুন closeout-এ আছে। [Phase 05.3 report](STUDENT_V4_PHASE_05_3_FLASH_SEQUENCE_FAIRNESS_BN.md)
