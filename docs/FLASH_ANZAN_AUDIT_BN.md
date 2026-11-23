# Flash Anzan V1 — implementation-পূর্ব audit

২২ নভেম্বর ২০২৬; branch `main`; শুরুতে working tree clean।

- `lib/session.ts`: Better Auth session, fresh disabled-user/institute check, role ও permission guards আছে। নতুন authentication প্রয়োজন নেই।
- `server/group-access.ts`: many-to-many assignment দিয়ে tenant-scoped access; mutation-এ group share lock assignment revocation-এর সঙ্গে coordinated। `Group.teacherId` authorization নয়। এটি reuse হবে।
- `lib/permissions.ts`, `server/permissions.ts`: role defaults ও persisted ALLOW/DENY। Flash-এর পৃথক capability যোগ হবে; assignment capability admin privileges দেবে না।
- `server/practice.ts`: PracticeSession-এর server-side grading ও currentLevelId update আছে। `server/scheduled-exam.ts` একই practice engine ব্যবহার করে। Flash এই tables/services/modes ব্যবহার করবে না।
- `server/academic-levels.ts`: teacher-controlled Academic Level ও history আলাদা। Flash এই state লিখবে না। পুরোনো practice progression-এর আচরণ এই task-এ পরিবর্তন করা হবে না।
- `server/question-bank.ts`, `server/level-access.ts`: existing curriculum bank/prerequisite আলাদা। Flash signed-integer sequences, independent timing এবং question snapshots প্রয়োজন; existing bank reuse উপযুক্ত নয়।
- `server/student-progress.ts`, `server/student-gamification.ts`: PracticeSession-ভিত্তিক existing reports/rewards। Flash results যোগ করে existing calculations পরিবর্তন করা হবে না।
- `server/homework.ts`: original group scope ও snapshot historical access-এর নজির আছে। Flash recipients assignment-এর সময় materialize হবে; পরে group move history সরাবে না।
- `server/teacher.ts`, `server/group-assignments.ts`: active institute ও group assignment scopes, concurrent membership locks আছে। Flash target selection একই scope ব্যবহার করবে।
- Prisma migrations additive; dedicated local PostgreSQL regression runner source DB read-only fingerprint করে disposable database তৈরি করে। Production/source DB-তে migration/seed নয়।
- Next 16.2.6 installed Server/Client Components, Route Handlers ও Server Action forms guides পড়া হয়েছে। Server Action-এর প্রত্যেক entry-তে auth হবে; client props-এ unsubmitted correct answers পাঠানো হবে না।
- Existing navigation client-side; flag value server shell থেকে prop হিসেবে যাবে। Flag off-এ navigation/entry/action/page বন্ধ, Flash tables query নয়।

## নির্বাচিত architecture

Dedicated set/question, immutable assignment snapshot, recipient, attempt/answer, level/progress/promotion/event tables। প্রতিটি tenant-bound FK composite। Server clock question window/locking/scoring নির্ধারণ করবে; client `performance.now()` দিয়ে display করবে। Teacher presentation শুধু browser playback; student attempt নয়। Attempts ও progression student-scoped transaction lock-এ serialize হবে। Set edit optimistic revision check করবে।

Risks: mobile background timer throttling, network latency, answer leakage, group reassignment, duplicate requests, concurrent progression, historical snapshots। এগুলোর focused tests এবং feature-off existing regression verification প্রয়োজন। Browser-only assessment cheating সম্পূর্ণ ঠেকানোর দাবি করা হবে না।
