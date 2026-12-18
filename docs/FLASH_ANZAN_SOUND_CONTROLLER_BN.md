# Flash Anzan Sound Controller

## চূড়ান্ত রিলিজ অডিট — ১৮ ডিসেম্বর ২০২৬

**স্থানীয় যাচাই ও staging QA-এর জন্য GO। সরাসরি production release-এর জন্য NO-GO।** Linux x64 runtime, আসল ফোনে audio/interrupt এবং production-এর public origin ও migration অবস্থা যাচাই বাকি। এই অডিটে production database, deployment বা পরিবেশের সেটিং বদলানো হয়নি।

### ১. Blank answer তদন্ত

আগের ব্যর্থ Chrome run-এ server deadline ছিল ১০,৪০০ ms। প্রথম উত্তর ৬ সেভ হয় ৫,৬৩১ ms-এ। দ্বিতীয় উত্তর ১০,৪৫৫ ms-এ blank হিসেবে lock হয়। পুরোনো trace-এ দ্বিতীয় input, submit বা request body ছিল না। ওই নির্দিষ্ট ঘটনার কারণ অনির্ধারিত। Server আগে গ্রহণ করেছিল এমন উত্তর হারানোর প্রমাণ নেই।

নতুন পরীক্ষায় ৩২০ CSS pixel-এ synthetic student, END, দুই প্রশ্ন, প্রতি সংখ্যা ৫০০ ms, প্রতি উত্তর ২,২০০ ms ও graded gap ১,০০০ ms রাখা হয়। বাড়তি delay ছাড়া আগের code-এ sound on, off ও control তিনবারই ২/২ হয়। এরপর দ্বিতীয় প্রশ্নের playback confirmation response ব্রাউজারে ৯৫০ ms আটকে রেখে উত্তর ঘর আসার প্রায় ৩০০ ms পরে ঘরে ক্লিক করে `-1` টাইপ ও Lock করা হয়। DOM input, click, submit, outgoing answer এবং database lock timestamp মিলিয়ে দেখা হয়েছে।

| পরীক্ষা | Input | পাঠানো দ্বিতীয় উত্তর | DB-তে দ্বিতীয় lock | Score |
| --- | --- | --- | --- | --- |
| আগে, sound on | disabled | null | ১০,৪৯৬ ms | ১/২ |
| আগে, sound off | disabled | null | ৯,৪৪৭ ms | ১/২ |
| পরে, sound on | editable | −১ | ৯,২০৬ ms | ২/২ |
| পরে, sound off | editable | −১ | ৯,২১১ ms | ২/২ |

**নিশ্চিত ত্রুটি ও সমাধান।** `flash-student-player.tsx`-এ background sync এবং answer submit একই `busy` দিয়ে input বন্ধ করত। Sync-এর সময় keystroke হারিয়ে যেত। ফলে sound বন্ধ থাকা অবস্থায়ও deadline-এর আগে খালি উত্তর পাঠানো গেছে। এখন draft লেখা যায়। Lock চাপলে সেই প্রশ্নের একটি উত্তর অপেক্ষায় থাকে। আগের request সফল হলে প্রশ্নের পরিচয়, lock, interruption ও window যাচাই করে পাঠানো হয়। Error, exit বা window শেষ হলে অপেক্ষমাণ উত্তর পরের প্রশ্নে যায় না। ব্যবহারকারী নিজে খালি উত্তর lock করতে পারেন। Deadline-এর আগে server-এ না পৌঁছালে এখনও blank হতে পারে। Server clock, scoring ও qualification অপরিবর্তিত।

প্রাসঙ্গিক অংশ `components/flash-anzan/flash-student-player.tsx:226–227, 291–342, 539–542, 650–658` ও `server/flash-anzan.ts:984–1028`। নতুন regression-এ negative, zero, ইচ্ছাকৃত blank, delay, failed sync, expired window, অন্য tab-এর lock, exit এবং response হারানোর পর পুনরায় state নেওয়া আছে।

### ২. শব্দ, গতি ও অনুমতি

- **সংখ্যা ও ছন্দ।** `lib/flash-anzan.ts:68–74` অনুযায়ী সবচেয়ে দ্রুত ২০০ ms এবং সবচেয়ে ধীর ১০,০০০ ms। উভয় player-এর automated test-এ দুই প্রান্তে একই সংখ্যা, sign, blank ও একবার করে pop যাচাই হয়েছে। Teacher-এর Pause, Resume ও Replay-ও পরীক্ষা হয়েছে। Chrome touch emulation-এ graded EACH-এ `+2 +2 -4` ও `-2 -2 +3` দুই গতিতেই ৬/৬ pop, ২টি READY এবং ০ ও −১ lock করে ২/২। DOM mutation observer ও oscillator start-এর ব্যবধান সর্বোচ্চ প্রায় ০.৪ ms। এটি browser callback-এর ব্যবধান। স্পিকার থেকে কখন শব্দ বেরিয়েছে তা মাপা হয়নি।
- **Feedback ও recovery।** EACH-এ server verdict পাওয়া গেলে feedback হয়। END-এ প্রশ্নভিত্তিক সঠিক/ভুলের শব্দ নেই। Teacher touch run-এ বিরতির ৪৫০ ms-এ বাড়তি cue হয়নি, Resume-এর পরও মোট ছয়টি pop, Replay প্রথম সংখ্যা থেকে শুরু হয়েছে। Student exit-এর পর database-এ `INTERRUPTED` ও `qualified=false`। Renderer stall, missing sequence, dropped response ও reconnect স্বয়ংক্রিয়ভাবে অনুকরণ করা হয়েছে। মোবাইল নেটওয়ার্ক বিচ্ছিন্ন করে মাঠপর্যায়ের পরীক্ষা হয়নি।
- **Volume ও envelope।** আগে খুব কম volume-এ decay-এর স্থির লক্ষ্য ০.০০১ peak ছাড়িয়ে যেতে পারত। `flash-audio.ts:40–54` এখন peak-এর ১০% ও ০.০০১-এর মধ্যে ছোটটি নেয়। AudioContext স্থগিত হলে active node থামে। Chrome OfflineAudioContext-এ ৪৮ kHz-এ দশটি default waveform পরীক্ষা হয়েছে। সবগুলোর শুরু শূন্য, peak ১-এর নিচে, শেষের পরে শ্রাব্য নমুনা জমেনি। Pop ৬৫০ Hz থেকে প্রায় ৪৬৮ Hz, ৪০ ms, attack ৭.২ ms। Pop/Ready-এর peak ০.০৪৩২/০.১৭৯৮ ও RMS ০.০১২৮/০.০৪৫৫। এই পরীক্ষায় clipping মেলেনি। দীর্ঘক্ষণ শুনলে ক্লান্তি হয় কি না, তা ব্যবহারকারীর listening test ছাড়া নিশ্চিত করা যাবে না।
- **Policy ও preference।** Admin-only write, Teacher cap, forged settings, student-only preference, expired session, foreign institute ও snapshot isolation পরীক্ষিত। `lib/flash-sound.ts:125–154` পুরোনো snapshot-এও বর্তমান restriction প্রয়োগ করে। আগে Prepare-এর পুরোনো preference Start-এর নতুন mute মুছে দিতে পারত। এখন Start-এর সর্বশেষ preference নেওয়া হয় এবং এই tab-এ ইচ্ছাকৃত mute পরিবর্তন অগ্রাধিকার পায়। Teacher-এর ইতোমধ্যে খোলা presentation-এ policy পরিবর্তন সরাসরি পৌঁছায় না। পরিবর্তনের পর পুনরায় খুলতে হবে। Student-এর পরের সফল state sync-এ নতুন policy প্রযোজ্য হয়।
- **Accessibility।** Chrome touch emulation ও axe-core-এ Admin sound management (৩৯০ px), Teacher সেটিংস (৭৬৮ px), Student preparation ও player controls (৩২০ px) অংশে overflow বা নিশ্চিত WCAG violation পাওয়া যায়নি। Admin ও Teacher-এর contrast নির্ণয় অসম্পূর্ণ ছিল। পুরো পেজ, বাস্তব screen reader বা সব theme-এর অনুমোদন দেওয়া হয়নি।

### ৩. সব skipped test-এর হিসাব

সাধারণ Vitest run-এ ৬৯৮ pass, ০ fail ও ১৩২ skip। ছয়টি ফাইলেই `CLASS_PERFORMANCE_TEST_DATABASE_URL` না থাকলে suite বন্ধ থাকে। প্রতিটি ফাইল `node scripts/test-class-performance-db.mjs server/<suite>.integration.test.ts` দিয়ে নতুন, পৃথক local PostgreSQL database-এ চালানো হয়েছে।

| Suite | ফল | যাচাইয়ের প্রধান ক্ষেত্র |
| --- | --- | --- |
| flash-anzan | ৪৯/৪৯ | Permission, snapshot, playback, deadline, scoring, progression |
| class-performance | ১৫/১৫ | Date, revision, history |
| group-assignments | ২২/২২ | Teacher assignment ও isolation |
| homework-uploads | ৩১/৩১ | Upload, authorization ও recovery |
| reports | ১২/১২ | Filter, visibility ও score |
| student-practice | ৩/৩ | Concurrent submission, tenant boundary ও deadline |

**মোট ৮৩০টি পৃথক test পাস।** সাধারণ run-এর ১৩২টি skip-এর মধ্যে আর কোনোটি পরীক্ষাবহির্ভূত নেই। প্রতিটি database suite-এর source fingerprint অক্ষত ছিল। আলাদা HTTP acceptance ৬৭/৬৭। TypeScript, ESLint ও Windows x64 production build পাস। প্রথম lint-এ নতুন test mock-এর একটি alias error ধরা পড়ে। সংশোধনের পর ০ error, অন্য ফাইলে আগের ৬টি warning। Build-এর production source বর্তমান source-এর সঙ্গে hash মিলিয়ে দেখা হয়েছে।

### ৪. Migration ও release সিদ্ধান্ত

Prisma validate, নতুন local database-এ ৩৬টি migration, migrate status এবং দ্বিতীয় deploy পাস করেছে। দ্বিতীয়বার কোনো pending migration ছিল না। আলাদা QA clone-এ পুরোনো Institute, User, Flash set ও Assignment-এর আগের column-গুলোর hash অপরিবর্তিত। পুরোনো on/off flag অক্ষত ও নতুন session JSON null। স্থানীয় Node 24.22.1, PostgreSQL 17, Flash flag, auth URL ও প্রয়োজনীয় variable-এর উপস্থিতি যাচাই হয়েছে। কোনো secret রিপোর্টে নেই।

Production GO দেওয়ার আগে চারটি কাজ বাকি।

1. Linux x64 glibc-তে clean install, Prisma generate, build ও Sharp trace check চালিয়ে দেখা। Lockfile-এ Linux dependency মেলে। এই মেশিনে Docker/WSL বা Linux runner নেই।
2. অনুমোদিত staging-এ public origin ও `BETTER_AUTH_URL`, Flash flag, private configuration, schema ও migration status মিলিয়ে preference PUT ২০৪ এবং পুরোনো assignment পরীক্ষা করা। Production-এর তথ্য সরাসরি যাচাই হয়নি।
3. আসল Android Chrome/PWA এবং iOS Safari-তে Start, mute, volume, phone call/background interruption, network loss, speaker ও Bluetooth পরীক্ষা করা। মাঝারি volume-এ দ্রুত repeated number কয়েক মিনিট শুনে শিক্ষক ও শিক্ষার্থীর feedback নেওয়া।
4. Light ও dark theme-এ Admin/Teacher contrast এবং বাস্তব screen reader দিয়ে controls যাচাই করা।

### ৫. প্রমাণ ও পরিবর্তিত ফাইল

এই অডিটে runtime পরিবর্তন কেবল `components/flash-anzan/flash-student-player.tsx` ও `components/flash-anzan/flash-audio.ts`। Test পরিবর্তন `components/flash-anzan/flash-player.test.ts`, `components/flash-anzan/flash-audio.test.ts` ও `lib/flash-sound.test.ts`। নতুন migration বা server rule পরিবর্তন হয়নি।

স্থানীয় evidence `.data/sound-audit/`-এ `repro.json`, `slowBefore.json`, `slowAfter.json`, `touchFast.json`, `touchSlow.json`, `pcm-2.log`, `a11y2.json`, `tests-final.json`, ছয়টি suite-এর log, `migration.log`, `legacy.log`, `tsc-final.log`, `lint-final.log`, `build.log` ও `http.log`। আগের ব্যর্থ click-এর trace `.data/flash-sound/browser-164452.json`। প্রথম waveform ও accessibility harness-এর setup ব্যর্থতাও সংরক্ষিত। এগুলো স্থানীয় QA artifact। নিচের implementation report-এ আগের run-এর ফল সংরক্ষিত আছে।

## কী বদলেছে

আগে question set ও assignment-এ একটি `soundEnabled` flag থাকত। দুই player-এ READY alert চালানোর আলাদা frame callback ছিল। Student mute রিলোডের পর হারিয়ে যেত। Teacher start-এর আগে browser audio activation শেষ হওয়ার অপেক্ষা করত।

এখন দুই player একই Web Audio controller ব্যবহার করে। দৃশ্যমান frame React DOM-এ বসার পর question position ও number index দিয়ে প্রতিটি term শনাক্ত করা হয়। একই মানের পরপর দুটি সংখ্যা আলাদা cue পায়। চিহ্ন ও মান pitch নির্ধারণে ব্যবহৃত হয় না। শূন্যস্থান, বিরতি ও exit-এ চলমান tone বন্ধ হয়। অল্প সময় থাকলে pop ছোট হয়, ১৫ ms-ও হাতে না থাকলে বাদ যায়। পুরোনো cue জমিয়ে পরে বাজানো হয় না।

READY-এর visual lead আগের ৮০০ ms। Teacher gap শূন্য হলে আগের উত্তর দেওয়ার সময়ের শেষ অংশেই cue দেখা যায়। Student-এর graded sequence delivery, answer lock ও result-এর সময় server নিয়ন্ত্রণ করে। Feedback পেতে EACH-এ server-এর প্রকাশিত উত্তর ও verdict দুটিই লাগে। Blank-এর জন্য ভুলের tone বাজে না। END-এ প্রতি প্রশ্নের verdict শোনানো হয় না। Result সেভ হলে qualification ও settings অনুযায়ী একটি Achievement অথবা Session complete সুর বাজে। Interrupted result এবং পুরোনো result সরাসরি খুললে celebration হয় না।

## নিয়ন্ত্রণ ও সংরক্ষণ

- **Admin** — `/admin/flash-anzan` → Sound management। Institute master switch, default profile, teacher override, প্রতি event-এর Allowed, default selection, type, Hz, duration ও volume নিয়ন্ত্রণ করা যায়। Allowed বন্ধ করলে ওই event block হয়। Volume teacher-এর সর্বোচ্চ সীমাও নির্ধারণ করে। Restore defaults-এর পরে Save sound settings প্রয়োজন।
- **Teacher** — `/teacher/flash-anzan/sets/new` অথবা বিদ্যমান set → Sound settings। Profile পাল্টানো, অনুমোদিত event ও volume পরিবর্তন, preview এবং Restore admin defaults করা যায়। Event বদলালে Custom হয়। Save draft বা Publish set-এ সংরক্ষণ হয়। নতুন assignment-এর snapshot-এ নির্বাচিত event ও volume যায়। আগে দেওয়া assignment আলাদা থাকে।
- **Student** — `/student/flash-anzan` → Prepare exercise → Open practice। Start-এর আগে mute করা যায়। Player থেকে mute বা personal volume বদলানো যায়। ১০০% অর্থ session-এ অনুমোদিত volume-এর সম্পূর্ণ অংশ। Browser থেকে আলাদা authenticated PUT কেবল নিজের preference সংরক্ষণ করে। সংযোগ বিচ্ছিন্ন হলে স্থানীয় পছন্দ কার্যকর থাকে এবং save ব্যর্থ হলে বার্তা আসে।

Institute-এর বর্তমান policy set save, assignment, Start ও বিদ্যমান student sync-এ প্রয়োগ হয়। চলমান teacher presentation page খোলার সময়কার policy ব্যবহার করে। Admin পরিবর্তনের পরে presentation পুনরায় খুলুন। আগের set বা assignment-এর session settings খালি থাকলে আগের READY-only বা muted আচরণ কার্যকর থাকে। পুরোনো set-এ Restore admin defaults এবং Save দিয়ে নতুন profile নেওয়া যায়।

| Profile | যে শব্দগুলো চালু থাকে |
| --- | --- |
| Focus (নতুন সেটের প্রাথমিক পছন্দ) | Ready, Number flash, Answer time, Session complete |
| Fun | Incorrect ছাড়া সব |
| Exam | Ready ও Answer time |
| Silent | সব বন্ধ |
| Custom | Admin-এর সীমার মধ্যে নির্বাচিত event |

Admin-এর নির্ধারিত tone, frequency ও duration সব profile-এ প্রযোজ্য। Teacher নিজের পছন্দে volume কমাতে পারেন যদি Admin অনুমতি দেন। Student-এর ৫০% volume প্রয়োগ হয় ওই session-এর প্রতিটি অনুমোদিত শব্দের ওপর। উদাহরণস্বরূপ Number flash-এর volume ২০ হলে Student ৫০% বেছে নিলে কার্যকর মান ১০ হয়। Profile পাল্টালেও Admin-এর নিষেধাজ্ঞা বহাল থাকে।

Web Audio শুরু হয় Start, Preview বা Sound on চাপার পর। শব্দের জন্য আলাদা ফাইল ডাউনলোড বা playback চলাকালে আলাদা timer ব্যবহার করা হয় না। নতুন tone চালুর আগে পুরোনো oscillator বন্ধ হয়। Welcome চালু থাকলে প্রথম countdown tick বাদ যায়। পরের READY-এর আগে যথেষ্ট সময় না থাকলে feedback বাদ যায়। Sound unavailable হলেও visual playback ও server clock চলতে থাকে।

## Migration ও release

`20261218010000_flash_sound_controller` migration তিনটি nullable JSONB column যোগ করে। এগুলো `Institute.flashSoundPolicy`, `FlashAnzanSet.soundSettings` ও `User.flashSoundPreference`। Assignment-এর বিদ্যমান JSON snapshot পুনর্ব্যবহার করা হয়েছে। Backfill প্রয়োজন নেই। অনুমোদিত release-এ নতুন Prisma client generate করুন এবং নতুন runtime চালুর আগে সঠিক database-এ `prisma migrate deploy` চালান। আগের application version-এ ফিরলে nullable column রেখে দেওয়া যায়।

## শোনার ও তুলনার পরীক্ষা

1. Admin হিসেবে Sound management খুলে মাঝারি device volume-এ প্রতিটি Preview আলাদা করে চাপুন। Session start, Countdown, Question ready, Number flash, Answer time, Answer submit, Correct answer, Incorrect answer, Session complete ও Achievement মিলিয়ে দশটি শুনুন। Number flash-এর default ৬৫০ Hz, ৪০ ms ও volume ২০। Ready-এর volume ৮০। ধরন বা duration পাল্টে আবার Preview করুন।
2. Teacher হিসেবে দুই প্রশ্ন দিন। প্রথমটি `+5 +1 +1 -4`, দ্বিতীয়টি `-2 -2 +4`। Interval ০.৫ সেকেন্ড রাখুন। Focus-এ READY-এর পর প্রথম থেকে শেষ পর্যন্ত প্রতিটি সংখ্যায় একটি ছোট pop শুনবেন। Blank-এ নীরবতা থাকবে। Pause, Resume ও Replay পরীক্ষা করুন।
3. Exam-এ Ready ও Answer time শুনুন। Silent-এ সম্পূর্ণ নীরবতা পরীক্ষা করুন। Fun-এ শুরু, countdown, submit ও result শুনুন। Custom-এ Incorrect চালু করে EACH mode-এ ছাত্র হিসেবে প্রথম উত্তর ৩, দ্বিতীয় উত্তর ১ lock করুন। ফল প্রকাশের আগে correctness cue শোনা যাবে না। END mode-এ একই সেট আবার তুলনা করুন।
4. Admin থেকে Number flash-এর Allowed বন্ধ করে Save করুন। Teacher editor পুনরায় খুলে lock দেখুন। Student হিসেবে নতুন attempt-এ pop বন্ধ থাকা পরীক্ষা করুন। নিজের volume কমিয়ে বা mute করে অন্য ডিভাইসে একই অ্যাকাউন্টে পরের attempt খুলুন। অন্য student-এর পছন্দ আলাদা থাকবে।

## পরিবর্তিত ফাইল

- Policy ও validation — `lib/flash-sound.ts`, `server/flash-anzan.ts`, `app/flash-anzan/actions.ts`, `app/api/flash-anzan/preferences/route.ts`।
- Player ও UI — `components/flash-anzan/`-এর `flash-audio.ts`, `flash-pages.tsx`, `flash-sound-settings.tsx`, `flash-studio.tsx`, `flash-presentation.tsx`, `flash-student-player.tsx`, `use-flash-preference.ts`।
- Data — `prisma/schema.prisma`, `prisma/migrations/20261218010000_flash_sound_controller/migration.sql`।
- Regression — `lib/flash-sound.test.ts`, `components/flash-anzan/flash-audio.test.ts`, `components/flash-anzan/flash-player.test.ts`, `server/flash-anzan.integration.test.ts`, `app/api/flash-anzan/preferences/route.test.ts`।

## প্রাথমিক implementation-এর যাচাই ও সীমাবদ্ধতা

- Vitest-এ ৯৮টি suite-এর ৬৮৬টি test পাস করেছে। ৬টি suite-এর ১৩২টি test সাধারণ run-এ skip হয়েছে। আলাদা স্থানীয় PostgreSQL-এ Flash integration ৪৯/৪৯ পাস। প্রথম run-এ আগের group পরিবর্তন সংক্রান্ত একটি authorization test ৫ সেকেন্ডে timeout হয়েছিল। Timeout না বাড়িয়েই পরের দুই run পাস করেছে। স্থানীয় source database-এর পরীক্ষিত fingerprint অপরিবর্তিত ছিল।
- Windows-এ production build ও স্বতন্ত্র `tsc --noEmit --incremental false` পাস করেছে। ESLint-এ ০ error ও অন্য চারটি ফাইলে আগের ৬টি unused variable warning আছে। Linux x64 Sharp trace check এই OS-এ চলে না।
- Production build-এর বিরুদ্ধে স্থানীয় HTTP পরীক্ষায় ৬৭/৬৭ পাস করেছে। দুই attempt-এ ১০০% score, answer privacy, sequence release, level progression, ভিন্ন institute-এর access প্রত্যাখ্যান, feature flag এবং আগের route যাচাই করা হয়েছে। Source database-এর সব table-এর fingerprint অপরিবর্তিত। ফলাফল `.data/flash-http-1797590795320/results.json`।
- স্থানীয় production build ও synthetic account দিয়ে Chrome-এ Admin ৩৯০, Teacher ৭৬৮ ও Student ৩২০ CSS pixel-এ পরীক্ষা হয়েছে। দশটি Preview-এর নির্ধারিত duration, Admin save, Teacher profile পরিবর্তন ও draft save, Student volume সংরক্ষণ, reload-এর পর mute এবং saved result tone যাচাই করা হয়েছে। দুই player-এই দুই প্রশ্নে দুটি READY ও `+5 +1 -3 +2`-এর জন্য ঠিক চারটি ৪০ ms pop পাওয়া গেছে। Student-এর ফল ২/২, server duration ১০,৪০০ ms।
- প্রথম browser পরীক্ষায় proxy-র অভ্যন্তরীণ URL মিলিয়ে দেখায় preference save ৪০৩ দিয়েছিল। এখন public origin-এর জন্য `BETTER_AUTH_URL` ব্যবহার করা হয়। Deployment-এ সেটি browser-এর public origin-এর সঙ্গে মিলতে হবে। অন্য origin ও expired session প্রত্যাখ্যানের test আছে।
- একটি click run-এ দ্বিতীয় উত্তর lock হওয়ার প্রমাণ পাওয়া যায়নি এবং database-এ blank ছিল। ওই run থেকে কারণ নির্ধারণ করা যায়নি। একই ২,২০০ ms answer window-তে input সক্রিয় হওয়া পর্যন্ত অপেক্ষা করে Enter এবং Lock answer click দিয়ে আলাদা দুটি run-এ ২/২ সেভ হয়েছে। Assessment-এর timing বা scoring বদলানো হয়নি।
- স্থানীয় evidence `.data/flash-sound/`-এ `full-tests.log`, `db.log`, `lint.log`, `build.log`, `browser-164532.json` (Enter) ও `browser-result.json` (click)। এগুলো স্থানীয় QA artifact। Chrome-এ DOM ও Web Audio node-এর সময় মাপা হয়েছে। বাস্তব Android/iOS, speaker বা Bluetooth latency ও শ্রুতিমাধুর্য হাতে যাচাই করা বাকি।
