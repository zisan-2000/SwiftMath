# SwiftMath V7 Teacher · Phase 02 route coverage

**Baseline** `6b93ca7` · ১১ ডিসেম্বর ২০২৬ · ঢাকা।

Source inventory অনুযায়ী `app/teacher`-এ Phase 01-এর মতোই ২৪টি page file আছে। Flash set route-এ `new` ও existing set আলাদা screen state। Teacher account shared `/account`-এ এবং install guidance existing PWA prompt/sheet-এ। নিচে `{group}`, `{student}`, `{occurrence}`, `{set}` যথাক্রমে scoped record ID।

## Classes ও Student Management

- **`/teacher/groups`** — Assigned classroom index, enrolment totals ও অনুমোদিত Create Group dialog। Source `listTeacherGroups` ও `createGroupAction`।
- **`/teacher/groups/{group}`** — Classroom পরিচয়, ছাত্র/পরীক্ষার সংখ্যা, task links ও permitted recent changes। Source `loadTeacherGroupPageContext`, scheduled exam queries ও teacher activity।
- **`/teacher/groups/{group}/students`** — Searchable roster, Add Student, profile, practice level ও password reset। ইমেইল roster payload থেকে বাদ গেছে। নাম/contact search বজায় আছে।
- **`/teacher/groups/{group}/students/{student}`** — Academic ও practice level overview, existing attempt/speed details, class marks, contact, level assignment ও group move। Account ও grading controls disclosure-এ। Per-student Flash এবং Homework-এর জন্য নতুন cross-record aggregation যোগ করা হয়নি। Authorized Homework History-তে student filter এবং Flash Studio-তে assignment results আছে।
- **`/teacher/groups/{group}/settings`** — Effective/default time limit, per-level override, reset, question configuration ও existing protected group deletion। Edit actions permission-aware।
- **`/teacher/groups/{group}/questions`** — Level switch, institute/group state, pending toggle feedback। Existing question/answer display এবং effective override rules।
- **`/teacher/groups/{group}/performance`** — Date/revision, maximum mark, decimal entry, attendance, search, bulk mark, draft warning, save এবং date history। একই form controls mobile/desktop layout-এ থাকে। Filtered-out students submit payload-এ থাকে।
- **`/teacher/groups/{group}/performance/ranking`** — Date/range ও searchable class marks ranking। Rank, marks, classes ও attendance existing server calculation থেকে।

## Exams ও Homework

- **`/teacher/exams`** — Open/upcoming/closed windows, group, level, question এবং attempt counts। Schedule group chooser ও authorized cancel confirmation।
- **`/teacher/groups/{group}/exams`** — Group window details, schedule editor, validation, cancel restrictions এবং stored participation count। Current Teacher surface-এ individual official exam-result route নেই।
- **`/teacher/homework`** — Awaiting Review shortcut, group assignment index এবং history। Teacher permission + assigned-group scope।
- **`/teacher/groups/{group}/homework`** — Existing schedules, occurrence deadlines, materialization status, review entry, new weekly/manual assignment এবং pause/activate/archive।
- **`/teacher/homework/history`** — Date, student, level, page, status ও timing filters, latest/older attempts, private photo ও permitted review।
- **`/teacher/groups/{group}/homework/{occurrence}`** — Phase 01 photo switch, zoom/rotate, roster, scoring, navigation ও recovery। Phase 02-তে session loss-এর structured save response।

## Flash Anzan

- **`/teacher/flash-anzan`** — Question library, assignment form, Flash levels, promotion এবং authorized assignment/review details। Server feature flag ও পৃথক capabilities।
- **`/teacher/flash-anzan/sets/{set}`** — Existing builder ও `new` state, supported question/sequence editing, preview, save/publish এবং validation।
- **`/teacher/flash-anzan/sets/{set}/play`** — Teacher presentation, stage, pause/resume, fullscreen, sound, review ও exit। Playback state machine, timing এবং graded student player আগের code ব্যবহার করে।

## Insights ও Staff Workspaces

- **`/teacher/groups/{group}/analytics`** — Classroom completion, accuracy, activity, speed ও student breakdown। Visible chart-এর পাশাপাশি readable daily figures।
- **`/teacher/ranking`** — Assigned group practice/exam ranking, existing period/group/level filters, speed ও accuracy। Class marks ranking আলাদা।
- **`/teacher/reports`** — Existing scope, date, group/student ও sections builder এবং export/print rules। Teacher form styles scoped।
- **`/teacher/notifications`** — Date groups, unread state, existing filters, pagination, mark-read ও alert settings।
- **`/teacher/activity`** — নিজের অনুমোদিত classroom changes, group filter এবং date sections। Institution-wide audit admin flow-এর বিষয়।
- **`/account`** — Teacher profile, password, sound, push settings, notification preferences ও standard PWA Install App। Student/Admin/Super Admin shared route-এ নিজেদের role composition পায়।

## Phase 01 reference checks

- **`/teacher`** — Teaching Desk, next exam, Homework queue, existing analytics ও primary navigation।
- **`/teacher/students`** — Cross-group directory, contact/name search, filters ও student app share/install।
- **`/teacher/groups/{group}/homework/{occurrence}`** — Photo ও grading reference উপরে covered।

## Functional coverage ও সীমা

- **Teaching Desk ও Student Directory** — Rendered reference, task links, mobile navigation এবং matched Directory search sample। Class roster-এ authorized contact search থেকে profile navigation আলাদা browser check।
- **Groups, overview, roster, profile** — Group এবং profile navigation ও settings disclosure exercised। Create Group, Add Student, account reset, manual academic/practice assignment ও group move controls present। সব mutation আলাদা end-to-end run হয়নি।
- **Group settings ও Question overrides** — Effective/default times, unsaved time-limit feedback এবং authorized controls render। Restricted editor browser test-এ persisted times দেখা গেছে, edit/delete controls অনুপস্থিত। Browser fixtures-এ question bank খালি ছিল। Populated question toggle এবং group delete-এর dedicated browser run বাকি।
- **Marks ও class ranking** — Marks entry-তে bulk/decimal/search, Enter এবং DB persistence verified। Sort/range semantics database suite-এ। Ranking read/filters-এর screenshots আছে।
- **Global ও group Exams** — Open/upcoming/closed composition ও group links render। Browser-এ invalid window, create ও confirm cancellation exercised। Student active-exam engine-এর সঙ্গে existing tests run হয়েছে।
- **Homework, group Homework, history, review** — Queue link, page filter, manual setup fields, First/Final photo, 503 retry, 401/403, safe retry এবং DB read-back exercised। Weekly/materialization ও schedule-status edits local browser-এ পৃথকভাবে চালানো হয়নি।
- **Flash workspace, builder, player** — Synthetic published set, assignment results এবং draft form rendered। Existing set এবং presentation playback start exercised। Isolated Flash suite passage, authorization ও timing cover করে। Browser-এ assignment create ও promotion পৃথকভাবে চালানো হয়নি।
- **Analytics, Ranking, Reports** — Analytics render, filter scope, ranking ও Report Builder controls verified। Reports isolated data/permission suites pass। Every report format-এর physical print/export check pending।
- **Notifications, Activity ও Account** — Date sections, filter controls ও Account entry rendered। Security disclosure ও install guidance verified। Student/Admin/Super Admin Account regression smoke pass। Actual push delivery, TalkBack ও VoiceOver pending।

## Individual quality scorecard

ক্রম visual / ২৫, usability / ২৫, native-like / ২৫, performance / ১০, function / ৫, accessibility / ৫, motion / ৫। Screenshot, browser workflows ও code review-ভিত্তিক engineering assessment। Physical-device এবং stakeholder assessment পৃথক।

- **Teaching Desk · ৯০ → 90/100** (24+23+22+8+5+4+4; target থেকে 5 কম)। Queue ও next exam reference; মাঠপর্যায়ের LCP বাকি। 24 viewport/theme case। [Visual evidence](../.data/teacher-v7-phase02/index.html#desk)
- **Student Directory · ৯২ → 92/100** (23+25+22+9+5+4+4; target থেকে 3 কম)। Search ও filter reference; physical keyboard বাকি। 24 viewport/theme case। [Visual evidence](../.data/teacher-v7-phase02/index.html#students)
- **Groups · 91/100** (23+24+22+9+5+4+4; target থেকে 4 কম)। এক list-এ enrolment দেখে সরাসরি group-এ যাওয়া যায়। 24 viewport/theme case। [Visual evidence](../.data/teacher-v7-phase02/index.html#groups)
- **Group overview · 91/100** (23+24+22+9+5+4+4; target থেকে 4 কম)। Metrics সংক্ষিপ্ত এবং classroom task links পাশাপাশি। 24 viewport/theme case। [Visual evidence](../.data/teacher-v7-phase02/index.html#group)
- **Group Students · 90/100** (23+24+22+8+5+4+4; target থেকে 5 কম)। Search এবং admin controls আলাদা; বড় roster interaction field measurement বাকি। 24 viewport/theme case। [Visual evidence](../.data/teacher-v7-phase02/index.html#roster)
- **Student profile · 89/100** (23+23+22+8+5+4+4; target থেকে 6 কম)। Overview, class dates ও account actions; dedicated exam/Flash portfolio data unavailable। 24 viewport/theme case। [Visual evidence](../.data/teacher-v7-phase02/index.html#profile)
- **Group settings · 88/100** (22+23+21+9+5+4+4; target থেকে 7 কম)। Timer override ও delete disclosure; physical conflict/keyboard QA বাকি। 24 viewport/theme case। [Visual evidence](../.data/teacher-v7-phase02/index.html#settings)
- **Question overrides · 88/100** (22+23+21+9+5+4+4; target থেকে 7 কম)। Level URL, selected state ও pending toggle; low-end long question list বাকি। 24 viewport/theme case। [Visual evidence](../.data/teacher-v7-phase02/index.html#questions)
- **Class marks entry · 92/100** (23+25+22+9+5+4+4; target থেকে 3 কম)। Decimal, Enter, sticky save ও filtered roster write-back। 24 viewport/theme case। [Visual evidence](../.data/teacher-v7-phase02/index.html#marks)
- **Class marks ranking · 89/100** (22+23+22+9+5+4+4; target থেকে 6 কম)। Rank, score ও attendance সবই label সহ list-এ। 24 viewport/theme case। [Visual evidence](../.data/teacher-v7-phase02/index.html#classRanking)
- **Exam window list · 89/100** (22+24+22+8+5+4+4; target থেকে 6 কম)। Window status groups, question count ও attempts; per-student result capability নেই। 24 viewport/theme case। [Visual evidence](../.data/teacher-v7-phase02/index.html#exams)
- **Group exam schedule ও details · 89/100** (22+24+22+8+5+4+4; target থেকে 6 কম)। Editor ও cancel confirmation; physical date control ও existing host timezone semantics বাকি। 24 viewport/theme case। [Visual evidence](../.data/teacher-v7-phase02/index.html#groupExams)
- **Homework index · 91/100** (23+24+22+9+5+4+4; target থেকে 4 কম)। Review queue upfront, group index এবং global history। 24 viewport/theme case। [Visual evidence](../.data/teacher-v7-phase02/index.html#homework)
- **Homework schedules ও creation · 88/100** (22+23+22+8+5+4+4; target থেকে 7 কম)। Weekly/manual modes ও occurrence actions; long schedule list review বাকি। 24 viewport/theme case। [Visual evidence](../.data/teacher-v7-phase02/index.html#groupHomework)
- **Homework history · 88/100** (22+23+22+8+5+4+4; target থেকে 7 কম)। Filters collapsed, status/date shown; long history sustained performance বাকি। 24 viewport/theme case। [Visual evidence](../.data/teacher-v7-phase02/index.html#history)
- **Photo grading ও session recovery · ৯২ → 92/100** (24+24+22+9+5+4+4; target থেকে 3 কম)। Photo viewing, explicit retry এবং same-identity guard; closed-tab draft recovery বাকি। 24 viewport/theme case। [Visual evidence](../.data/teacher-v7-phase02/index.html#review)
- **Flash Studio, assignments, levels ও reports · 88/100** (23+23+21+8+5+4+4; target থেকে 7 কম)। Library ও assignment/level sections; বড় library device QA বাকি। 24 viewport/theme case। [Visual evidence](../.data/teacher-v7-phase02/index.html#flash)
- **Flash builder · New · 88/100** (23+23+21+8+5+4+4; target থেকে 7 কম)। Existing numeric sequence editor ও preview; long-session device QA বাকি। 24 viewport/theme case। [Visual evidence](../.data/teacher-v7-phase02/index.html#flashNew)
- **Flash builder · Existing · 88/100** (23+23+21+8+5+4+4; target থেকে 7 কম)। Existing set, timing ও result semantics; assisted text entry বাকি। 24 viewport/theme case। [Visual evidence](../.data/teacher-v7-phase02/index.html#flashSet)
- **Flash presentation · 90/100** (24+23+22+8+5+4+4; target থেকে 5 কম)। Phase-specific stage, controls ও fullscreen; native landscape projection বাকি। 24 viewport/theme case। [Visual evidence](../.data/teacher-v7-phase02/index.html#flashPlay)
- **Group Analytics · 89/100** (23+23+22+8+5+4+4; target থেকে 6 কম)। Accessible daily numbers, separate speed and accuracy; screen reader বাকি। 24 viewport/theme case। [Visual evidence](../.data/teacher-v7-phase02/index.html#groupAnalytics)
- **Practice/Exam ranking · 88/100** (22+23+22+8+5+4+4; target থেকে 7 কম)। Filter semantics ও readable leaderboard; large list QA বাকি। 24 viewport/theme case। [Visual evidence](../.data/teacher-v7-phase02/index.html#ranking)
- **Report Builder · 87/100** (22+23+21+8+5+4+4; target থেকে 8 কম)। Filter scope, existing report/export rules; physical print verification বাকি। 24 viewport/theme case। [Visual evidence](../.data/teacher-v7-phase02/index.html#reports)
- **Notifications · 89/100** (22+23+22+9+5+4+4; target থেকে 6 কম)। Dates, unread state, filtering ও preferences; actual device delivery বাকি। 24 viewport/theme case। [Visual evidence](../.data/teacher-v7-phase02/index.html#notifications)
- **Activity timeline · 89/100** (22+23+22+9+5+4+4; target থেকে 6 কম)। Date grouping ও scoped filter; populated multi-page host variation বাকি। 24 viewport/theme case। [Visual evidence](../.data/teacher-v7-phase02/index.html#activity)
- **Account, settings ও install · 90/100** (23+23+22+9+5+4+4; target থেকে 5 কম)। Role-specific workspace ও install guide; installed PWA confirmation বাকি। 24 viewport/theme case। [Visual evidence](../.data/teacher-v7-phase02/index.html#account)

**Overall 89.3/100।** Lowest 87, highest 92, ৯৫ target meeting 0/26। Physical PWA, real screen reader, production telemetry ও stakeholder comparison বাকি।
