# SwiftMath V4 · Phase 01.1 Scheduled Exam Results

## সমস্যাটি কোথায় ছিল

Scheduled Exam submit-এর পরে server score save করলেও কিছু ক্ষেত্রে Student “Answers submitted. Opening your result.” দেখে একই runner-এ আটকে থাকতেন। Phase 01-এর V3 ও V4 captures-এ এই আচরণ দেখা গিয়েছিল। এবার একই Next.js 16.2.6 production build এবং আলাদা loopback PostgreSQL fixtures দিয়ে সেটি পুনরুৎপাদন করা হয়েছে।

প্রধান sequence ছিল **Start exam → একটি answer দিয়ে Home-এ ফেরা → Resume exam → Submit answers**। ব্যর্থ তিনটি baseline run-এ database row ছিল `COMPLETED` এবং accuracy ১০০%। Action-এর HTTP 200 response এবং তার পরের RSC GET response দুটোতেই Results content ছিল। তবু DOM-এ runner এবং submission-confirmed message থেকে গেছে। একই URL-এ document reload দিলে Results এসেছে।

- Service worker চালু, worker অনুপস্থিত এবং browser HTTP cache বন্ধ অবস্থায় একই failure হয়েছে। Worker-সহ requests-এর উৎস ছিল network। RSC response-এর cache headers ছিল private/no-store।
- Resume-এর পর submission-এর **আগে** runner-কে পূর্ণ document হিসেবে খুলে দিলে পুরোনো build-এই auto-result কাজ করেছে। App-এর `router.refresh()` suppress ও delay করেও soft-resumed runner-এর failure ফিরেছে।
- তাই সমস্যার জায়গা ছিল Next App Router-এর **একই route-এ soft-resumed runner থেকে Results view-এর client commit**। Persisted score, request authorization, deadline, server cache invalidation ও service-worker cache থেকে stale result পাওয়ার প্রমাণ এই reproduction-এ মেলেনি। কোনো একক Next.js internal reducer-এর defect আলাদাভাবে দাবি করা হচ্ছে না।

[Baseline network trace](../.data/student-exam-fix/baseline-trace.json) · [Router isolation trace](../.data/student-exam-fix/router-isolation.json) · [পুরোনো runner state](../.data/student-exam-fix/baseline-worker.png)

## কী বদলেছে

**Server receipt পেলেই canonical session URL-এ browser document navigation হয়।** `COMPLETED` বা `EXPIRED` confirmation-এর পরে runner `window.location.replace()` দিয়ে বর্তমান authenticated route খুলে। নতুন document request-এ existing page loader PostgreSQL-এর persisted status থেকে Results render করে। একই URL, permission boundary, Mathematics Atelier shell এবং result UI ব্যবহৃত হয়। প্রয়োজনে “Open saved result” একই native navigation-এর link হিসেবে থাকে। Response আসার আগে Student অন্য route-এ গেলে completion callback তাঁকে পুরোনো exam-এ ফিরিয়ে আনে না।

- **Slow response** · Submitting state-এ দ্বিতীয় mutation আটকে যায়। Database receipt নিশ্চিত হওয়ার আগে draft মুছে ফেলা হয় না।
- **Lost response** · Server commit-এর আগে প্রথম status read এসে গেলে bounded backoff-সহ সর্বোচ্চ চারবার receipt পড়া হয়। Receipt check কোনো answer আবার submit করে না।
- **Failed request** · Receipt নিশ্চিত করা না গেলে draft থাকে এবং Retry submission পাওয়া যায়। Retry-তে বিদ্যমান idempotent submission path ব্যবহৃত হয়।
- **Deadline** · একই server-authoritative expiry ও auto-submit ব্যবহৃত হয়। Server `EXPIRED` save করলে সেই Results খোলে।
- **Concurrent tabs** · Completion hint অন্য tab-কে read-only receipt check করতে বলে। Focus, reconnect ও history restore-এও receipt যাচাই হয়। Server confirmation ছাড়া hint থেকে draft clear বা result navigation হয় না। Conflicting submissions-এর ক্ষেত্রে existing row lock প্রথম committed verdict ধরে রাখে।
- **Permission ও isolation** · Read-only receipt-এ active session এবং একই submit permission যাচাই হয়। Denied check কোনো result দেয় না বা passive tab-কে অন্য route-এ ঠেলে দেয় না। Query student ও institute দিয়ে scoped, শুধু status ফেরায়। Grading action-এর authorisation এবং result page loader আগের মতোই চলে।

## পরিবর্তিত ফাইল

- [Practice runner](../components/student/practice-runner.tsx) · confirmed result navigation, draft lifecycle, status recovery ও tab synchronization।
- [Receipt এবং navigation helpers](../lib/student-practice-submission.ts) · terminal-state check, bounded receipt reads এবং native navigation।
- [Practice server actions](../app/student/practice/actions.ts) · passive receipt reads-এর explicit permission guard। Submission action-এর grading এবং `revalidatePath` বজায় আছে।
- [Runner regression tests](../components/student/practice-runner.test.ts) · delayed success, duplicate click, lost response, retry, timeout এবং verified cross-tab signal।
- [Receipt permission tests](../app/student/practice/actions.test.ts) · scoped status read এবং permission denial।
- [Phase 01 রিপোর্ট](STUDENT_V4_PHASE_01_APP_SHELL_REPORT_BN.md) · আগের observation-এর পাশে Phase 01.1 রিপোর্টের রেফারেন্স।

Scoring, database schema, official deadlines, question payload, Flash runner এবং Dashboard content-এ এই phase-এর পরিবর্তন লাগেনি। Reproduction-এ শুধু dedicated synthetic databases ব্যবহৃত হয়েছে।

## পরীক্ষার evidence

- **Toolchain** · TypeScript ও production build pass। ESLint-এ error ০ এবং আগের ৬টি warning। পূর্ণ Vitest run-এ **৫৭৭ pass, ০ fail, ১২২ skip**। এর মধ্যে ৭টি নতুন runner ও receipt test pass করেছে। [Vitest log](../.data/student-exam-fix/tests-final.log) · [ESLint log](../.data/student-exam-fix/lint-final.log) · [Production build log](../.data/student-exam-fix/build.log)
- **PostgreSQL integration** · Student Practice ৩/৩ এবং Flash Anzan ৩৯/৩৯। Existing isolated runner-এর source fixture fingerprint অপরিবর্তিত ছিল। [Integration evidence](../.data/student-exam-fix/db-tests.log)
- **Authenticated Chromium** · Service worker চালু রেখে Start ও Resume, saved result-এর document request, passive second tab, ২ সেকেন্ড delay, commit-এর পরে response drop, commit-এর আগে failure এবং retry, দুই conflicting submit, ও automatic timeout পরীক্ষা হয়েছে। Browser একই ২ সেকেন্ড grace policy-তে স্বাভাবিক auto-submit-এর `COMPLETED` result এবং request ইচ্ছাকৃতভাবে বিলম্বিত করলে `EXPIRED` result খুলেছে। Original deadline ও saved score database-এর সঙ্গে মিলেছে। [Browser results](../.data/student-exam-fix/browser-results.json) · [Resume](../.data/student-exam-fix/screenshots/exam-active-resumed.png) · [Saved Results](../.data/student-exam-fix/screenshots/exam-saved-results.png) · [Expired Results](../.data/student-exam-fix/screenshots/expired-results.png)
- **Repeated run** · চূড়ান্ত build-এ ১১টি browser scenario pass করেছে। নতুন scheduled exam fixtures দিয়ে সাতটি exam-specific scenario আবার চালালে ৭/৭ pass করেছে। দুই run-এই browser page exception ০। [Repeated exam results](../.data/student-exam-fix/browser-repeat.json)
- **Adjacent modes** · Standard, Challenge ও Review একই Results transition-এ ১০০% দেখিয়েছে। Standard-এর level-up হয়েছে। Challenge ও Review-তে level-up হয়নি। Flash Anzan-এ playback, দুই answer lock ও ২/২ saved result পুনরায় দেখা হয়েছে। [Flash saved result](../.data/student-exam-fix/screenshots/flash-saved-results.png)

## Verification limit

নেটওয়ার্ক দীর্ঘ সময় বিচ্ছিন্ন থাকলে একটি private receipt বা Results fetch করার জন্য reconnect প্রয়োজন। সেই সময় unconfirmed draft Retry submission-এর জন্য রাখা হয়। Physical Android/iOS, installed PWA এবং production traffic এই run-এ যাচাই হয়নি। Windows build সফল হয়েছে। Linux x64 Sharp output-trace check এই OS-এ skip হয়েছে।
