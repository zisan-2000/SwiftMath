# Smart Abacus Coach ও Guardian Learning Passport · চূড়ান্ত অডিট

১৯ ডিসেম্বর ২০২৬ · Git ভিত্তি `623088ec7e7dd397f3098504f834ca7134da8ab0` · Windows · স্থানীয় ডেটা

**সিদ্ধান্ত** লোকাল QA চালানো যাবে। বাস্তব শিক্ষার্থীর জন্য প্রকাশ স্থগিত। শিক্ষক অনুমোদন, প্রকৃত বাংলা কণ্ঠ, সাশ্রয়ী ফোন এবং পাইলটের ফল ছাড়া প্রাথমিক সাত পাঠকেও প্রকাশযোগ্য ঘোষণা করা যাচ্ছে না।

## কীভাবে পড়বেন

নথি দুটির ৬৪ ও ২৫টি নম্বরযুক্ত সেকশন নিচে। প্রতিটি সারিতে মূল নথির লাইন পরিসর, যাচাইয়ের স্তর ও ফাইলের সংকেত দিয়েছি। সংকেত চাপলে সংশ্লিষ্ট সোর্স ও প্রমাণ পাবেন। একই সেকশনের শর্তভেদে সিদ্ধান্ত বদলাতে পারে। [লাইন ধরে তালিকা](SMART_COACH_REQUIREMENTS.csv) মূল ইংরেজি শর্ত, বাংলা মূল্যায়ন, সোর্স ও প্রমাণসহ ফিল্টার করা যায়। মূল নথির সূচনাবাক্য, উদাহরণ এবং প্রাসঙ্গিক ব্যাখ্যাও সূচিতে আছে। এগুলো আলাদা বাধ্যতামূলক ফিচারের সংখ্যা নয়। প্রস্তাবিত নাম বা নমুনা রঙের বদলে সমতুল্য কার্যকারিতা মূল্যায়ন করা হয়েছে। কোডের নমুনা, ফাঁকা লাইন ও টেবিলের শিরোনাম আলাদা শর্ত হিসেবে গণনা করা হয়নি।

[বর্তমান ম্যানুয়াল পরীক্ষা](SMART_COACH_MANUAL_BN.md) · [আগের নকশা, মাইগ্রেশন ও রোলব্যাক](SMART_COACH_UI_UX_BN.md) · [প্রমাণের ফোল্ডার](coach-evidence/audit/)

- P · `SwiftMath_Master_Product_Development_Prompt.txt` · SHA-256 `49a6f7ad9a2f737b488ce0f1e0dfb81b5abea733314a857a2f98b92dfac7f79d`
- U · `SwiftMath_Dedicated_UI_UX_Master_Prompt.txt` · SHA-256 `fd11d9da0e2b7675dc91c1a7f0d6489f8c86a99abea391cbea32ec2a0cba9dd6`

| সংকেত | শ্রেণি | সেকশন |
|---|---|---:|
| V | Fully Implemented and Verified | 25 |
| I | Implemented but Not Fully Verified | 32 |
| P | Partially Implemented | 5 |
| N | Not Implemented | 0 |
| T | Pending Teacher Approval | 3 |
| H | Pending Physical Device or Human Testing | 24 |
| X | Not Applicable, with justification | 0 |

V কেবল উল্লেখিত পরিধি ও পরিবেশে প্রমাণিত। I-তে কিছুর যাচাই এখনও অসম্পূর্ণ। P-তে ব্যবহারযোগ্য অংশের পাশাপাশি কাজ বাকি। T ও H প্রধান বাহ্যিক নির্ভরতা। N ও X উপশর্তে আছে। কোনো সামগ্রিক শতকরা স্কোর তৈরি করা হয়নি।

## পণ্য ও উন্নয়ন · ৬৪টি সেকশন

| নং ও লাইন | মূল সেকশন | অবস্থা | সোর্স | প্রমাণ ও সীমা |
|---|---|---|---|---|
| P1 · 21–38 | Your Role | **V** | [ARCH](#ref-arch) [TEST](#ref-test) | দায়িত্বের প্রমাণ হিসেবে কোড, নকশা, অডিট ও পরীক্ষা একসঙ্গে পর্যালোচনা। আনুষ্ঠানিক বিশেষজ্ঞ স্বীকৃতি দাবি নেই। |
| P2 · 40–56 | Product Context | **P** | [LESSON](#ref-lesson) [JOURNEY](#ref-journey) [REPORT](#ref-report) | প্রথম দিনের অভিজ্ঞতা আছে। চার মাসের রেকর্ড আছে। পূর্ণ চার মাসের শিক্ষাক্রম নেই। |
| P3 · 58–80 | The Core Product Vision | **P** | [PLAYER](#ref-player) [ENGINE](#ref-engine) [ADAPT](#ref-adapt) [REPORT](#ref-report) | দেখা, নির্দেশনা, স্বাধীন চেষ্টা, সংশোধন, ব্যক্তিগত অনুশীলন ও পারিবারিক প্রমাণ আছে। উন্নত মানসিক গণনার পাঠ বাকি। |
| P4 · 82–108 | Why This Must Become a Killer Feature | **H** | [PLAYER](#ref-player) [TEACH](#ref-teach) [REPORT](#ref-report) | বাড়ির অনুশীলন ও প্রমাণভিত্তিক রিপোর্ট কার্যকর। নিয়মিত ব্যবহার, তত্ত্বাবধান ও বাণিজ্যিক মূল্য পাইলটে যাচাই চাই। |
| P5 · 110–133 | Core Design Philosophy | **I** | [ARCH](#ref-arch) [ENGINE](#ref-engine) [STYLE](#ref-style) | নিয়মভিত্তিক, স্থানীয় গণনা। AI, AR, ক্যামেরা, নতুন প্যাকেজ নেই। খরচ ও অভিজ্ঞতার দীর্ঘমেয়াদি যাচাই বাকি। |
| P6 · 139–178 | Mandatory Repository Audit | **V** | [ARCH](#ref-arch) [NAV](#ref-nav) [TEST](#ref-test) | পোর্টাল, কাঠামো, মডেল, সংস্করণ, শিক্ষক, শব্দ, PWA ও চলতি পরিবর্তনের তালিকা এবং ধাপ নিচে। |
| P7 · 184–201 | Student Experience Principles | **H** | [PLAYER](#ref-player) [AUDIO](#ref-audio) [JOURNEY](#ref-journey) | নির্দেশিত অভিযান, ছোট চ্যালেঞ্জ ও উদযাপন আছে। বাংলা কণ্ঠ ও শিশু নিজে ব্যবহার করতে পারে কি না বিচার বাকি। |
| P8 · 203–234 | Smart Coach Home Screen | **V** | [HOME](#ref-home) [ENTRY](#ref-entry) [JOURNEY](#ref-journey) | নাম, আজকের পাঠ/সময়, আবার শুরু, ধাপ, শেষ অর্জন ও আজকের গণনা আছে। ঐচ্ছিক streak বাদ। |
| P9 · 236–272 | Adventure-Based Learning Journey | **P** | [JOURNEY](#ref-journey) [ADAPT](#ref-adapt) [LESSON](#ref-lesson) | সাতটি বাস্তব ধাপে খোলা, চলমান, সম্পন্ন, পুনরভ্যাস, আয়ত্ত ও লক আছে। শিক্ষক কাজ দিতে পারেন। উন্নত মাইলফলক প্রকাশিত নয়। |
| P10 · 274–337 | Core Lesson Lifecycle | **V** | [PLAYER](#ref-player) [HOME](#ref-home) [ADAPT](#ref-adapt) | প্রদর্শনী, অনুসরণ, অনুশীলন, স্বাধীন প্রশ্ন, সহায়তা ও পরবর্তী কাজ। চ্যালেঞ্জে সাহায্যের পরে অতিরিক্ত চেষ্টা। আয়ত্ত আলাদা। |
| P11 · 343–382 | Build a Production-Quality Digital Abacus | **H** | [BOARD](#ref-board) [ENGINE](#ref-engine) [STYLE](#ref-style) | ১:৪ বোর্ড, স্থানীয় মান, ট্যাপ, টান, কিবোর্ড, রিসেট, নির্দেশক, স্থির প্রদর্শন। আসল স্পর্শের অনুভূতি ও প্রতিষ্ঠানের রীতি বাকি। |
| P12 · 384–408 | Deterministic Abacus State Engine | **V** | [ENGINE](#ref-engine) [BOARD](#ref-board) | ০–৯৯৯ দশমিক অবস্থা, সঠিক স্থান, দিক, সীমা, পূর্বাবস্থা ও পুনরাবৃত্তি পরীক্ষা। অ্যানিমেশন বা নেটওয়ার্কে গণনা নির্ভর করে না। |
| P13 · 410–449 | Step-by-Step Formula Teaching | **T** | [LESSON](#ref-lesson) [ENGINE](#ref-engine) [UNIT](#ref-unit) | প্রাথমিক ৭টি পাঠ আছে। সূত্রের ধাপ ও বিকল্প পদ্ধতি গণিত পরীক্ষায় আছে। ৫/১০-এর পরিপূরক, ক্যারি, ধার, মিশ্র ও মানসিক চর্চা শিক্ষকের অনুমোদনসাপেক্ষ। |
| P14 · 455–489 | Rule-Based Smart Coach | **V** | [ENGINE](#ref-engine) [PLAYER](#ref-player) [ADAPT](#ref-adapt) | বর্তমান গুটি ও লক্ষ্য থেকে পরবর্তী বৈধ চাল, ভুলের ধরন, সহায়তা ও পুনরভ্যাস। ৭ থেকে ৮ সংশোধনের পরীক্ষা আছে। |
| P15 · 491–526 | Progressive Hint System | **V** | [PLAYER](#ref-player) [ADAPT](#ref-adapt) [UNIT](#ref-unit) | ইঙ্গিত, নিয়ম, দৃশ্য, দেখানো, পুনঃচেষ্টা। নতুন ফলের সঙ্গে নির্দেশিত, ইশারা, সংশোধন, ব্যর্থ চেক ও স্বাধীন সাফল্য আলাদা। পুরোনো ফল সম্মিলিত। |
| P16 · 528–556 | Adaptive Daily Learning | **I** | [ADAPT](#ref-adapt) [ADMIN](#ref-admin) [HOME](#ref-home) | শিক্ষকের কাজ, অসমাপ্ত পাঠ, সাম্প্রতিক নির্ভুলতা, ভুল, সাহায্য ও ব্যবধান। ৫ বা ১০ মিনিটের পরিকল্পনা। বাস্তব বিভিন্ন দিনের ব্যবহার পর্যবেক্ষণ বাকি। |
| P17 · 558–585 | Skill Mastery System | **V** | [ADAPT](#ref-adapt) [TEACH](#ref-teach) [UNIT](#ref-unit) | আলাদা সফল দিন, প্রশ্নভেদ, শেষ পাঁচ সেশন, অনুশীলন, স্বাধীন সাফল্য ও পুনরভ্যাস। শিক্ষকের শারীরিক পর্যবেক্ষণ আলাদা। গতির নম্বর নেই। |
| P18 · 591–611 | My First 7 Days Challenge | **T** | [LESSON](#ref-lesson) [JOURNEY](#ref-journey) [COURSE](#ref-course) | প্রথম সাত দিনের সব পাঠ স্বাধীন গতিতে শেষ করা গেছে। স্থানীয় সাক্ষ্য আছে। প্রতিষ্ঠানের পাঠক্রম হিসেবে অনুমোদন বাকি। |
| P19 · 613–632 | First-Day WOW Moment | **H** | [HOME](#ref-home) [PLAYER](#ref-player) [COURSE](#ref-course) | প্রথম পরিচয়, গুটি নাড়ানো, চ্যালেঞ্জ, ভুল ঠিক করা, অর্জন ও অভিভাবকের সারাংশ দেখা গেছে। শিশু ও পরিবারের কাছে আকর্ষণ যাচাই চাই। |
| P20 · 634–652 | Admission Demonstration Mode | **V** | [DEMO](#ref-demo) [HOME](#ref-home) [PLAYER](#ref-player) | নমুনা, পরিচয়হীন প্রথম পাঠ, ভুল ও স্বাধীন চেষ্টা, স্থানীয় সারাংশ। সংরক্ষণ ফাংশন এড়ানো হয়। |
| P21 · 658–685 | Learning-First Gamification | **V** | [JOURNEY](#ref-journey) [HOME](#ref-home) [ADAPT](#ref-adapt) | দক্ষতার তারা, XP, প্রথম স্বাধীন সাফল্য, পুনরভ্যাসে ধরে রাখা ও সাত ধাপের ব্যাজ। পরীক্ষার র‍্যাঙ্ক অপরিবর্তিত। |
| P22 · 687–708 | Healthy Engagement Rules | **V** | [ADAPT](#ref-adapt) [UNIT](#ref-unit) [JOURNEY](#ref-journey) | দিন বাদে শাস্তি, লুট, কাউন্টডাউন বা চাপ নেই। একই দক্ষতার সর্বোচ্চ তিন তারা। দুর্বল পুনরভ্যাসে অর্জিত তারাও থাকে। |
| P23 · 714–739 | Visual Design Direction | **H** | [STYLE](#ref-style) [NAV](#ref-nav) [MASCOT](#ref-mascot) | বিদ্যমান ব্র্যান্ড, থিম, মাপ, আইকন ও চরিত্র। স্ক্রিনশট আছে। নান্দনিক গ্রহণযোগ্যতা পাইলটে। |
| P24 · 741–762 | Animation System | **H** | [STYLE](#ref-style) [PLAYER](#ref-player) [HOME](#ref-home) | গুটি, ধাপ, ইশারা, সাফল্য ও উদযাপন সীমিত CSS গতিতে। কম গতির বিকল্প আছে। সাশ্রয়ী ফোনে পরিমাপ বাকি। |
| P25 · 764–789 | Bengali Voice Guidance | **H** | [AUDIO](#ref-audio) [PLAYER](#ref-player) | স্থানীয় বাংলা কণ্ঠ, নির্দেশনা পুনরায় শোনা, লেখা ও বাতিল। Chrome-এ স্থানীয় বাংলা voice শূন্য। উচ্চারণ যাচাই হয়নি। |
| P26 · 791–818 | Sound Design | **H** | [AUDIO](#ref-audio) [PLAYER](#ref-player) [FLASH](#ref-flash) | শুরু, গুটি, পরের ধাপ, সংশোধন, শেষের সংকেত ও ব্যক্তিগত ভলিউম। মিউট ও পুনরুদ্ধার যাচাই। কানে শুনে গুণমান ও বাধা পরীক্ষা বাকি। |
| P27 · 824–837 | Guardian Experience | **H** | [REPORT](#ref-report) [PASS](#ref-pass) | কী শিখেছে, সংশোধন, নিজে করা, পরিবর্তন, পরের কাজ ও ঘরে সহায়তা দেখা যায়। অভিভাবকের বোঝার পরীক্ষা বাকি। |
| P28 · 839–864 | Guardian Learning Passport Dashboard | **V** | [REPORT](#ref-report) [ADAPT](#ref-adapt) [PASS](#ref-pass) | বর্তমান ধাপ, জমা সময়, পাঠ, সাফল্য, আয়ত্ত, ভুল, সপ্তাহ, শিক্ষক, বাড়ির কাজ ও অপ্রতুল তথ্য। সময় আনুমানিক। |
| P29 · 866–891 | Guardian Progress Visualization | **V** | [REPORT](#ref-report) [ADAPT](#ref-adapt) | ঢাকার তারিখ, নমুনা, একই দক্ষতা ও সংস্করণের স্বাধীন অনুপাত, সহায়তা, শিক্ষক ও স্বল্প নমুনার সতর্কতা। ভিন্ন পাঠের উন্নতির দাবি নেই। |
| P30 · 893–905 | Home Practice Guidance | **T** | [LESSON](#ref-lesson) [REPORT](#ref-report) [TEACH](#ref-teach) | পাঠভিত্তিক বাস্তব অনুশীলন, শিক্ষকের পৃথক সাক্ষ্য। ঘরের ভাষা ও আঙুলের পদ্ধতি প্রতিষ্ঠানের পর্যালোচনাধীন। |
| P31 · 907–930 | Guardian Access and Privacy | **I** | [PASS](#ref-pass) [DB](#ref-db) [AUTH](#ref-auth) | যাচাইকৃত সম্পর্কের ঘোষণা, ব্যক্তিগত একবারের কোড, সীমিত সেশন, বাতিল, টেন্যান্ট ও শুধু পড়া। একটি প্রথম প্রবেশের টাইমআউটের পুনঃপরীক্ষা নিচে। বাস্তব পরিচয় যাচাই প্রতিষ্ঠাননির্ভর। |
| P32 · 936–956 | Teacher Learning Management | **I** | [TEACH](#ref-teach) [ADAPT](#ref-adapt) [DB](#ref-db) | নিজের গ্রুপ, সাধারণ ভুল, পুনরভ্যাস, অ্যাসাইন, পর্যবেক্ষণ, শারীরিক নিশ্চিতকরণ ও প্রস্তুতি পর্যালোচনা। বড় ক্লাস ও একাধিক শিক্ষকের ব্যবহার বাকি। |
| P33 · 958–981 | Admin Curriculum and Policy Management | **I** | [ADMIN](#ref-admin) [LESSON](#ref-lesson) [UNIT](#ref-unit) | চালু/বন্ধ, পাঠের সীমা, পদ্ধতির পূর্বরূপ, সংস্করণ, বাংলা কণ্ঠ, সময়, আয়ত্ত ও ভূমিকা নিয়ন্ত্রণ। বাস্তব নতুন সংস্করণ দিয়ে রিলিজ মহড়া বাকি। |
| P34 · 983–996 | Role-Based Responsibilities | **I** | [AUTH](#ref-auth) [PASS](#ref-pass) [TEACH](#ref-teach) [ADMIN](#ref-admin) | প্রতিটি রুট ও মিউটেশনে অনুমতি। শিক্ষার্থী, অতিথি, আলাদা প্রতিষ্ঠান ও মালিকানা পরীক্ষা। সব কাস্টম permission combination চালানো হয়নি। |
| P35 · 1002–1023 | Architecture Requirements | **V** | [ARCH](#ref-arch) [ENGINE](#ref-engine) [DB](#ref-db) | পাঠ, গণিত, রানটাইম, অভিযোজন, সাফল্য, অডিও, রিপোর্ট ও persistence একই অ্যাপে পৃথক দায়িত্বে। |
| P36 · 1025–1052 | Learning Content Architecture | **I** | [LESSON](#ref-lesson) [UNIT](#ref-unit) [ADMIN](#ref-admin) | পরিচয়, সংস্করণ, পূর্বশর্ত, লক্ষ্য, চাল, পাঠভেদ, অনুমোদন ও নীতির যাচাই। বাংলা নির্দেশনার অর্থ শিক্ষক যাচাই করবেন। |
| P37 · 1054–1072 | Client-Side Interaction | **V** | [ENGINE](#ref-engine) [PLAYER](#ref-player) [AUDIO](#ref-audio) | স্থানীয় চাল, ইশারা, গতিবিধি ও অস্থায়ী অবস্থা। সার্ভার কেবল শুরু এবং চূড়ান্ত ফলের জন্য।  |
| P38 · 1074–1093 | Server-Side Responsibilities | **V** | [DB](#ref-db) [AUTH](#ref-auth) [ADAPT](#ref-adapt) | সার্ভার সংস্করণ, ভূমিকা, ইনস্টিটিউট, বৈধ পথ, পুনঃচেষ্টা ও পুরস্কার হিসাব করে। ক্লায়েন্টের XP বা mastery বিশ্বাস করে না। |
| P39 · 1095–1128 | Data Persistence | **I** | [DB](#ref-db) [ADAPT](#ref-adapt) [UNIT](#ref-unit) | ইন্ডেক্স, যৌগিক মালিকানা, লক, ডুপ্লিকেট প্রতিরোধ ও পুরোনো ইতিহাস। বড় ডেটায় query ও পুরোনো ভার্সনের পূর্ণ staging বাকি। |
| P40 · 1130–1157 | Network and Recovery | **I** | [HOME](#ref-home) [AUTH](#ref-auth) [PWA](#ref-pwa) | ট্যাবভিত্তিক অসমাপ্ত কাজ, পুনরায় লোড, ব্যর্থ জমা, পুনঃচেষ্টা, একযোগে জমা। সেশন শেষ বা ট্যাব বন্ধ হলে ড্রাফট বহন নিশ্চিত নয়। |
| P41 · 1159–1185 | Performance Requirements | **H** | [PERF](#ref-perf) [BOARD](#ref-board) [STYLE](#ref-style) | Chrome-এ স্থানীয় ইনপুট থেকে ফ্রেম ও gzip পরিমাপ। বাস্তব Android ও উচ্চ লোডের বাজেট খোলা। |
| P42 · 1191–1222 | Responsive Design | **H** | [STYLE](#ref-style) [BOARD](#ref-board) [PERF](#ref-perf) | আট মাপ ও ছোট ল্যান্ডস্কেপ Chrome-এ। আসল Android, iOS Safari, কিবোর্ড ও PWA বাকি। |
| P43 · 1224–1243 | Accessibility | **H** | [BOARD](#ref-board) [PLAYER](#ref-player) [STYLE](#ref-style) [AXE](#ref-axe) | অ্যাক্সেসিবল নাম, ফোকাস, ট্যাপ/কিবোর্ড, কম গতি, লেখায় নির্দেশনা। স্ক্রিন রিডার ও সম্পূর্ণ AA রিভিউ বাকি। |
| P44 · 1245–1262 | Child-Friendly Communication | **H** | [PLAYER](#ref-player) [HOME](#ref-home) [LESSON](#ref-lesson) | ইতিবাচক বাংলা, চাপহীন সাহায্য ও সংশোধন। শিশুর ভাষা বোঝার পরীক্ষা বাকি। |
| P45 · 1268–1296 | Non-Regression Requirements | **I** | [TEST](#ref-test) [NAV](#ref-nav) [FLASH](#ref-flash) [PWA](#ref-pwa) | ফ্ল্যাগ ও বিদ্যমান প্রবাহের unit, DB, HTTP এবং ভিজ্যুয়াল নমুনা। সব ভূমিকা ও ফোনের পূর্ণ রিগ্রেশন বাকি। |
| P46 · 1302–1321 | Phase 1 — Core Learning Foundation | **I** | [ENGINE](#ref-engine) [PLAYER](#ref-player) [DB](#ref-db) [AUDIO](#ref-audio) | শুরুর সম্পূর্ণ পথ ও ফল সংরক্ষণ চলে। কণ্ঠসহ ডিভাইস এবং শিক্ষকের যাচাই বাকি। |
| P47 · 1323–1339 | Phase 2 — Premium Student Experience | **H** | [JOURNEY](#ref-journey) [HOME](#ref-home) [DEMO](#ref-demo) [STYLE](#ref-style) | মানচিত্র, ব্যক্তিগত কাজ, সাফল্য, অডিও, ডেমো ও সাত পাঠ। মান ও স্বাচ্ছন্দ্যের পাইলট বাকি। |
| P48 · 1341–1354 | Phase 3 — Guardian and Teacher Value | **I** | [REPORT](#ref-report) [PASS](#ref-pass) [TEACH](#ref-teach) [ADMIN](#ref-admin) | সঞ্চিত ফল থেকে সপ্তাহ, দক্ষতা, বাড়ির কাজ, শিক্ষক ও অ্যাডমিন। ভিন্ন বাস্তব প্রতিষ্ঠানের পরীক্ষা বাকি। |
| P49 · 1356–1374 | Phase 4 — Educational Expansion | **P** | [LESSON](#ref-lesson) [UNIT](#ref-unit) [JOURNEY](#ref-journey) [TEACH](#ref-teach) | ধাপভিত্তিক ইঞ্জিন, বাস্তব পরামর্শ ও প্রস্তুতির সংকেত আছে। পূর্ণ শিক্ষাক্রম অনুপস্থিত। উন্নত মডিউল ও স্থানান্তরের মানদণ্ড অনুমোদন চাই। |
| P50 · 1376–1393 | Phase 5 — Final Quality Assurance | **I** | [TEST](#ref-test) [AXE](#ref-axe) [PERF](#ref-perf) [DB](#ref-db) | গণিত, কোড, ব্রাউজার, ডেটাবেস, ডিভাইস পরিকল্পনা ও নিরাপত্তার নমুনা। বাস্তব পাইলট হয়নি। |
| P51 · 1399–1427 | Mathematical Correctness Tests | **V** | [ENGINE](#ref-engine) [UNIT](#ref-unit) [BOARD](#ref-board) | একাধিক রড, সীমা, ভুল চাল, দ্রুত ইনপুট, শূন্য, বিকল্প ও সূত্রের গণিত পরীক্ষা। এর অর্থ পদ্ধতি অনুমোদিত নয়। |
| P52 · 1429–1446 | Learning Engine Tests | **V** | [UNIT](#ref-unit) [ADAPT](#ref-adapt) [TEACH](#ref-teach) | প্রশ্নের ক্রম, লক, ভুল, সাহায্য, পুনঃচেষ্টা, আয়ত্ত, স্বল্প তথ্য, সংস্করণ, অ্যাসাইন ও পুরস্কার পরীক্ষা। |
| P53 · 1448–1468 | Persistence and Security Tests | **I** | [DB](#ref-db) [PASS](#ref-pass) [AUTH](#ref-auth) [TEST](#ref-test) | ভুল মালিক, কোড, মেয়াদ, বাতিল, ভুয়া ফল, সমান্তরাল জমা ও বন্ধ অবস্থা। সব permission override-এর সমন্বয় বাকি। |
| P54 · 1470–1507 | Browser and Experience Tests | **I** | [COURSE](#ref-course) [TEACH](#ref-teach) [ADMIN](#ref-admin) [PASS](#ref-pass) | শিক্ষার্থী, শিক্ষক, অ্যাডমিন ও অভিভাবক Chrome-এ চলেছে। বাস্তব শিক্ষকের অনুমোদিত সংস্করণ বদলের পরীক্ষা বাকি। |
| P55 · 1509–1524 | Audio and Interaction Tests | **H** | [AUDIO](#ref-audio) [PLAYER](#ref-player) [FLASH](#ref-flash) | শব্দ তৈরির ঘটনা, কৃত্রিম speech API, ভলিউম, মিউট, বাতিল ও কণ্ঠহীন অবস্থা। প্রকৃত উচ্চারণ/ইন্টারাপশন বাকি। |
| P56 · 1526–1549 | Visual Quality Verification | **I** | [VIS](#ref-vis) [PERF](#ref-perf) [COURSE](#ref-course) | আসল ব্রাউজারের ছবি ও ভিডিও সংরক্ষিত। নমুনা পর্যালোচিত। সব ফোন ও থিমের প্রতিটি অবস্থা আলাদাভাবে দেখা হয়নি। |
| P57 · 1551–1569 | Final Engineering Verification | **I** | [TEST](#ref-test) [PERF](#ref-perf) [AXE](#ref-axe) | টাইপ, লিন্ট, বিল্ড, unit, DB, HTTP ও Chrome। Windows-এ Linux Sharp যাচাই বাদ পড়েছে। |
| P58 · 1575–1587 | Educational Success Metrics | **P** | [ADAPT](#ref-adapt) [REPORT](#ref-report) [TEACH](#ref-teach) | স্বাধীন ফল, সাহায্য, পুনরভ্যাস, পর্যবেক্ষণ ও পাঠ সম্পন্ন হওয়া মাপা যায়। উন্নত সূত্রের বাস্তব প্রমাণ নেই। |
| P59 · 1589–1607 | Business and Engagement Metrics | **I** | [ACT](#ref-act) [ADMIN](#ref-admin) | শুরু, প্রথম সেশন, সপ্তাহ, ফেরা, স্বাধীন সাফল্য, শিক্ষক ও সক্রিয় পাসপোর্টের সমষ্টি। দীর্ঘমেয়াদি ফল অনুমান করা হয়নি। |
| P60 · 1609–1628 | Real-World Pilot Testing | **H** | [PLAN](#ref-plan) [TEST](#ref-test) | বাজেট ফোন, শিক্ষার্থী, শিক্ষক ও অভিভাবক নিয়ে পরিকল্পনা এবং পর্যবেক্ষণ তালিকা আছে। পাইলট চালানো হয়নি। |
| P61 · 1634–1652 | Functional Acceptance Criteria | **I** | [COURSE](#ref-course) [DB](#ref-db) [TEACH](#ref-teach) [REPORT](#ref-report) | শুরুর কার্যকর গ্রহণযোগ্যতার প্রযুক্তিগত সাক্ষ্য আছে। প্রকৃত ব্যবহারযোগ্যতা ও পূর্ণ রিগ্রেশন খোলা। |
| P62 · 1654–1667 | Experience Acceptance Criteria | **H** | [VIS](#ref-vis) [STYLE](#ref-style) [PLAN](#ref-plan) | প্রথম সাফল্য, সামঞ্জস্য ও পড়ার সুবিধা নমুনায় দেখা গেছে। ব্যবহারকারী স্বীকৃতি বাকি। |
| P63 · 1669–1694 | Final Deliverables | **I** | [PLAN](#ref-plan) [VIS](#ref-vis) [TEST](#ref-test) | প্রয়োজনীয় নথি, সূত্র ও যাচাই এখানে এবং মূল প্রকল্প নথিতে। অনুপস্থিত বাহ্যিক যাচাই স্পষ্টভাবে চিহ্নিত। |
| P64 · 1696–1713 | Strict Implementation Rules | **V** | [ARCH](#ref-arch) [TEST](#ref-test) [DB](#ref-db) | স্থানীয় বিচ্ছিন্ন কাজ, কোনো নতুন প্যাকেজ, প্রকাশ, commit, push, deploy বা উৎপাদন পরিবর্তন নেই। |
## নকশা ও অভিজ্ঞতা · ২৫টি সেকশন

| নং ও লাইন | মূল সেকশন | অবস্থা | সোর্স | প্রমাণ ও সীমা |
|---|---|---|---|---|
| U1 · 17–37 | ROLE AND RESPONSIBILITY | **I** | [ARCH](#ref-arch) [STYLE](#ref-style) [TEST](#ref-test) | পরিধি শুধু Coach ও প্রয়োজনীয় সংযোগে। শিক্ষা, নিরাপত্তা, ফল ও প্রযুক্তি পৃথকভাবে যাচাই। বিশেষজ্ঞ বিচার বাকি। |
| U2 · 41–121 | MANDATORY REPOSITORY-AWARE DESIGN AUDIT | **V** | [ARCH](#ref-arch) [NAV](#ref-nav) [FLASH](#ref-flash) | বর্তমান Git, Next নির্দেশনা, প্যাকেজ, থিম, শেল, V4–V7, অডিও, PWA, পুনর্ব্যবহার ও আগের বিল্ড দেখা হয়েছে। |
| U3 · 125–169 | ZERO-UNNECESSARY-BURDEN ARCHITECTURE | **V** | [ARCH](#ref-arch) [STYLE](#ref-style) [AUDIO](#ref-audio) | বিদ্যমান React, CSS, SVG, স্থানীয় API। অতিরিক্ত প্রোডাকশন প্যাকেজ, Provider, animation framework বা আলাদা PWA নেই। |
| U4 · 173–213 | FEATURE FILE ORGANIZATION | **V** | [ARCH](#ref-arch) [ENGINE](#ref-engine) [PLAYER](#ref-player) | ফিচার ফোল্ডারে গণিত, কনটেন্ট, UI, রিপোর্ট ও সার্ভার আলাদা। সাজসজ্জার জন্য খালি ফাইল নেই। |
| U5 · 217–276 | EXISTING DESIGN SYSTEM PROTECTION | **I** | [STYLE](#ref-style) [NAV](#ref-nav) [ADMIN](#ref-admin) | scoped CSS, Button, Card, রিপোর্ট ও ব্র্যান্ড পুনর্ব্যবহার। ফোকাসড পাঠের জন্য native dialog। সব tenant palette পরীক্ষা বাকি। |
| U6 · 280–338 | VISUAL DESIGN IDENTITY | **H** | [STYLE](#ref-style) [VIS](#ref-vis) [MASCOT](#ref-mascot) | নিজস্ব চরিত্র, মৃদু রং, mint, gold, dark variant ও গভীরতা। ব্যক্তিগত পছন্দের যাচাই বাকি। |
| U7 · 342–389 | TYPOGRAPHY AND SPACING | **H** | [STYLE](#ref-style) [BOARD](#ref-board) [VIS](#ref-vis) | বাংলা fallback font, পরিমিত ফাঁক ও স্পর্শক্ষেত্র। ডেস্কটপ Chrome-এ যুক্তাক্ষর নমুনা দেখা হয়েছে। iOS ও Android glyph বাকি। |
| U8 · 393–452 | NAVIGATION INTEGRATION | **I** | [ENTRY](#ref-entry) [NAV](#ref-nav) [HOME](#ref-home) | একটি Home প্রবেশপথ, শেল ও পাঁচটি গন্তব্য অক্ষুণ্ণ। ফোকাস, ফিরে আসা, অসমাপ্ত পাঠ ও শব্দ নিয়ন্ত্রণ। ফোনের Back ও কিবোর্ড বাকি। |
| U9 · 456–777 | SCREEN-BY-SCREEN EXPERIENCE BLUEPRINT | **I** | [ENTRY](#ref-entry) [PLAYER](#ref-player) [JOURNEY](#ref-journey) [REPORT](#ref-report) [ADMIN](#ref-admin) [TEACH](#ref-teach) | ১৫টি দৃশ্যের আলাদা পরীক্ষা নিচে। প্রকৃত অভিভাবক ও শিশুর প্রতিক্রিয়া নেই। |
| U10 · 781–854 | INTERACTIVE ABACUS — SIGNATURE PRODUCT EXPERIENCE | **H** | [BOARD](#ref-board) [ENGINE](#ref-engine) [STYLE](#ref-style) | ফ্রেম, দাগ, স্থান, বৈধ গুটি, পয়েন্টার, বাতিল, ট্যাপ ও কী। টান ছাড়লে বৈধ অবস্থায় যায়। আঙুলের আরাম যাচাই বাকি। |
| U11 · 858–898 | ORIGINAL COACH CHARACTER | **V** | [MASCOT](#ref-mascot) [HOME](#ref-home) [PLAYER](#ref-player) | বিদ্যমান মৌলিক SVG-তে অভ্যর্থনা, শেখানো, ভাবনা, উৎসাহ ও উদযাপন। সরালে গণনা বদলায় না। |
| U12 · 902–936 | MOTION DESIGN SYSTEM | **I** | [STYLE](#ref-style) [PLAYER](#ref-player) [HOME](#ref-home) | সীমিত transform, চাপ, গুটি, ইশারা, সাফল্য, মাইলফলক ও reduced motion। স্ক্রল/মোশন বাস্তব ডিভাইসে বাকি। |
| U13 · 940–987 | AUDIO AND BENGALI VOICE EXPERIENCE | **H** | [AUDIO](#ref-audio) [FLASH](#ref-flash) [PLAYER](#ref-player) | Flash-এর low-level Web Audio পুনর্ব্যবহার। সক্রিয়করণ, volume, mute, replay, টেক্সট, অনুপস্থিত কণ্ঠ ও বাতিল। মানুষের শ্রবণ পরীক্ষা বাকি। |
| U14 · 991–1022 | LEARNING-FIRST GAMIFICATION | **V** | [JOURNEY](#ref-journey) [HOME](#ref-home) [UNIT](#ref-unit) | দক্ষতার ব্যাজ, XP, অগ্রগতি, সময়চাপহীন চ্যালেঞ্জ ও অর্জন ধরে রাখা। বাধ্যতামূলক streak নেই। |
| U15 · 1026–1075 | RESPONSIVE DESIGN CONTRACT | **H** | [STYLE](#ref-style) [PERF](#ref-perf) [VIS](#ref-vis) | আট প্রস্থ, ছোট উচ্চতা, landscape, dark, focus ও safe-area। বাস্তব টুলবার, বড় font ও কিবোর্ড বাকি। |
| U16 · 1079–1116 | EVERY UI STATE MUST BE DESIGNED | **I** | [HOME](#ref-home) [PLAYER](#ref-player) [AUTH](#ref-auth) [ADAPT](#ref-adapt) | ২২টি অবস্থার আলাদা তালিকা নিচে। সংযোগ ও মেয়াদ শেষের সব পথ ব্রাউজারে যাচাই হয়নি। |
| U17 · 1120–1147 | ACCESSIBILITY CONTRACT | **H** | [BOARD](#ref-board) [PLAYER](#ref-player) [AXE](#ref-axe) [STYLE](#ref-style) | কিবোর্ড, aria, reduced motion, forced colors ও স্বয়ংক্রিয় নমুনা। TalkBack/VoiceOver ও পূর্ণ কনট্রাস্ট পরীক্ষা বাকি। |
| U18 · 1151–1192 | PERFORMANCE BUDGET | **I** | [PERF](#ref-perf) [ARCH](#ref-arch) [ENGINE](#ref-engine) | রুটভিত্তিক JS ও ফ্রেম মাপা হয়েছে। Home-এ অতিরিক্ত ক্ষুদ্র chunk ও ডেটা পড়ার খরচ আছে। বড় ক্লাসে পুনঃপরিমাপ চাই। |
| U19 · 1196–1223 | PWA AND RESOURCE MANAGEMENT | **I** | [PWA](#ref-pwa) [AUDIO](#ref-audio) [PLAYER](#ref-player) | বিদ্যমান Serwist, ব্যক্তিগত পেজ NetworkOnly, অডিও ও টাইমার পরিষ্কার। ইনস্টল করা PWA বাকি। |
| U20 · 1227–1291 | IMPLEMENTATION SEQUENCE | **V** | [ARCH](#ref-arch) [PLAN](#ref-plan) [COURSE](#ref-course) | প্রাথমিক নিরীক্ষা, প্রথম পাঠ, সাত পাঠ, অ্যাডমিন/শিক্ষক/অভিভাবক, পরিমাপ ও পুনঃপরীক্ষার নথি সংযুক্ত। |
| U21 · 1295–1328 | STRICT NON-REGRESSION REQUIREMENTS | **I** | [NAV](#ref-nav) [TEST](#ref-test) [FLASH](#ref-flash) [PWA](#ref-pwa) | চালু ও বন্ধ, ডক, ভূমিকা, Flash, স্কোর ও পুরোনো রুটের নমুনা। সম্পূর্ণ ভিজ্যুয়াল রিগ্রেশন দাবি নেই। |
| U22 · 1332–1377 | VISUAL QUALITY ASSURANCE | **I** | [VIS](#ref-vis) [PERF](#ref-perf) | আগে-পরে Home, শিক্ষক, পাঠ, ভুল, ফল, অর্জন ও প্রাপ্তবয়স্কের স্ক্রিন। Chrome ভিডিও আছে। ফোনের তুলনা বাকি। |
| U23 · 1381–1419 | TESTING REQUIREMENTS | **I** | [TEST](#ref-test) [AXE](#ref-axe) [PERF](#ref-perf) [DB](#ref-db) | গণিত, component, DB, HTTP, ব্রাউজার, PWA নিয়ম, টাইপ, লিন্ট ও বিল্ড। আসল ফোন ও interruption বাকি। |
| U24 · 1423–1452 | FINAL DELIVERABLES | **I** | [PLAN](#ref-plan) [VIS](#ref-vis) [PERF](#ref-perf) | রং, উপাদান, স্ক্রিন, ফল, সীমা, নির্দেশিকা ও সিদ্ধান্ত নথিভুক্ত। বাস্তব ডিভাইস ফল অনুপস্থিত। |
| U25 · 1456–1476 | FINAL ACCEPTANCE CRITERIA | **H** | [VIS](#ref-vis) [PLAN](#ref-plan) [COURSE](#ref-course) [TEST](#ref-test) | ব্রাউজারে প্রাথমিক অভিজ্ঞতা কার্যকর। ভাষা, স্বাভাবিকতা, শিশু/অভিভাবক ও বাস্তব ফোনের অনুমোদন ছাড়া চূড়ান্ত গ্রহণযোগ্যতা নেই। |

## ১৫টি স্ক্রিন

|নং|অবস্থা|সোর্স|মূল্যায়ন|
|---|---|---|---|
|1|V|[ENTRY](#ref-entry)|Student Home-এ ছোট অ্যাবাকাস, পরের ধাপ, অবস্থা ও একক লিংক। জরুরি কাজের পরে।|
|2|V|[HOME](#ref-home)|Coach Home-এ আজকের কাজ, অসমাপ্ত পাঠ ও সময়। প্রথমবার শূন্য আয়ত্তের দাবি নেই।|
|3|V|[HOME](#ref-home) [MASCOT](#ref-mascot)|গুটি বন্ধুর পরিচয়, উদ্দেশ্য ও শুরু। পুনরায় সেটআপ লাগে না।|
|4|V|[JOURNEY](#ref-journey)|সংযোগ রেখা, নাম, নম্বর, আইকন, অবস্থা, বর্তমান ধাপ ও পুনরায় খোলা।|
|5|I|[PLAYER](#ref-player) [BOARD](#ref-board)|সংখ্যা, নির্দেশনা, অগ্রগতি ও কেন্দ্রীয় বোর্ড। খুব খাটো স্ক্রিনে নিচের নিয়ন্ত্রণ দেখতে স্ক্রল লাগে।|
|6|V|[PLAYER](#ref-player)|দেখানো, দিক, আবার দেখা ও পরের ক্রিয়া। বাটন প্রদর্শনী শেষে সক্রিয়।|
|7|V|[BOARD](#ref-board) [PLAYER](#ref-player)|প্রাসঙ্গিক গুটি, দিক, সঙ্গে করা। সাহায্য আয়ত্তের প্রমাণ নয়।|
|8|V|[PLAYER](#ref-player) [ADAPT](#ref-adapt)|স্বাধীন অবস্থায় আগে থেকে কোনো সমাধানের চিহ্ন নেই। চাইলে ইশারা, উত্তর যাচাই ও আলাদা হিসাব।|
|9|V|[PLAYER](#ref-player) [ENGINE](#ref-engine)|সেই বোর্ডে কোমল সংশোধনী, যাচাইয়ের আগে ভুল ঘোষণা হয় না।|
|10|V|[HOME](#ref-home) [ADAPT](#ref-adapt)|সংরক্ষিত ফল, নিজে/সহায়তা, অর্জিত তারা, বাসার নির্দেশনা ও পরের পাঠ।|
|11|V|[JOURNEY](#ref-journey)|ব্যাজের সঙ্গে কারণ, আয়ত্ত ধরে রাখা ও সাতটি সাফল্য।|
|12|V|[JOURNEY](#ref-journey) [COURSE](#ref-course)|স্বাধীন গতি, পরের ধাপ, পরিবারের সামনে দেখানো। সাত দিনের বাধ্যবাধকতা নেই।|
|13|I|[REPORT](#ref-report) [PASS](#ref-pass)|ছাত্র, তারিখ, সময়, প্রতিটি দক্ষতা, সহায়তা, স্বাধীন অনুপাত, পরামর্শ ও শিক্ষক। বাস্তব পাঠক যাচাই বাকি।|
|14|I|[TEACH](#ref-teach)|V7 তালিকা, দল, দুর্বলতা, পুনরভ্যাস, নোট, নিশ্চিতকরণ। বড় তালিকা বাকি।|
|15|I|[ADMIN](#ref-admin)|বিদ্যমান Card ও ফর্ম। নীতি, পাঠের সীমা, সংস্করণ, ভূমিকা ও অনুমতি। বাস্তব সংস্করণ রোলআউট বাকি।|

## ২২টি UI অবস্থা

|নং|অবস্থা|সোর্স|মূল্যায়ন|
|---|---|---|---|
|1|V|[HOME](#ref-home)|নতুন শিক্ষার্থী ও প্রথম কাজ|
|2|V|[HOME](#ref-home)|ফিরে আসা ও সংরক্ষিত ফল|
|3|V|[ADAPT](#ref-adapt)|শিক্ষকের কাজ নেই, পরবর্তী পাঠের সুপারিশ|
|4|I|[AUTH](#ref-auth) [HOME](#ref-home)|অনুপলব্ধ পাঠের জন্য scoped not-found ও ফিরে যাওয়ার লিংক|
|5|V|[HOME](#ref-home)|পাতা ও পাঠ খোলার লোডিং|
|6|V|[HOME](#ref-home) [PLAYER](#ref-player)|চলমান ড্রাফট ও পুনরারম্ভ|
|7|V|[PLAYER](#ref-player)|সঙ্গে করে শেখা|
|8|V|[PLAYER](#ref-player)|স্বাধীন প্রশ্ন|
|9|V|[PLAYER](#ref-player)|ভুলের প্রতিক্রিয়া|
|10|V|[PLAYER](#ref-player) [UNIT](#ref-unit)|সংশোধনের পর অনুরূপ চেষ্টা|
|11|V|[HOME](#ref-home)|ফল জমা ও উদযাপন|
|12|V|[JOURNEY](#ref-journey)|আগের ধাপ বাকি|
|13|I|[ADAPT](#ref-adapt)|পুনরভ্যাস প্রয়োজন, নিয়ম পরীক্ষা আছে|
|14|V|[AUDIO](#ref-audio)|বাংলা কণ্ঠ অনুপস্থিত, লেখায় নির্দেশনা|
|15|V|[AUDIO](#ref-audio)|শব্দ বন্ধ ও আগের মাত্রা ফেরত|
|16|I|[HOME](#ref-home)|ধীর সংযোগে অপেক্ষার লেখা, নির্দিষ্ট গতিতে throttling বাকি|
|17|V|[HOME](#ref-home)|জমার অপেক্ষা|
|18|V|[HOME](#ref-home)|সংযোগহীন অবস্থায় জমা স্থগিত|
|19|V|[HOME](#ref-home)|জমা হয়নি, পুনরায় জমা|
|20|I|[AUTH](#ref-auth) [HOME](#ref-home)|সেশন শেষ, পুনরায় লগইন। আগের সেশনের ড্রাফট স্বয়ংক্রিয়ভাবে স্থানান্তর হয় না|
|21|V|[AUTH](#ref-auth) [ADMIN](#ref-admin)|বন্ধ ফিচারের লিংক ও পাঠ অনুপস্থিত|
|22|I|[AUTH](#ref-auth) [TEACH](#ref-teach)|অনুমতিহীন প্রবেশ রোধ। সব role override পরীক্ষা বাকি|

## নিরীক্ষার পরিধি ও বাস্তবায়নের ধাপ

- **শুরুর অবস্থা** ব্যবহারকারীর মূল worktree-তে আগে থেকেই Coach–সংক্রান্ত পরিবর্তন ছিল। Git baseline, ফাইলের তালিকা, AGENTS.md, README, package.json, বিদ্যমান প্রকল্প নথি, ইনস্টল করা Next 16.2.6-এর সার্ভার মিউটেশন, CSS ও রুট হ্যান্ডলারের নির্দেশনা দেখা হয়েছে। আগের রিপোর্টের সংখ্যার ওপর ফল নির্ভর করে না। [পরিবর্তিত কোডের তালিকা](coach-evidence/audit/files.txt)।
- **পুনর্ব্যবহার** Next App Router, React 19, Prisma 7, PostgreSQL, Better Auth, Tailwind 4, next-themes, Lucide, Radix-ভিত্তিক UI, V6 Bead, V7 Workspace, student shell ও Serwist। Practice, Homework, Exam, Daily Mission, Ranking, রিপোর্ট, গ্রুপ এবং Flash-এর নিজস্ব অগ্রগতি, স্কোর, মিউট বা সময় পাল্টানো হয়নি। পুরোনো V4 নমুনা অগ্রগতি ব্যবহার করা হয়নি। পাঁচটি ডক গন্তব্য বজায় আছে। Coach-এ আলাদা পরীক্ষার ইঞ্জিন বা নতুন প্যাকেজ নেই।
- **ক্রম** বর্তমান পাঠ ও অনুমতি নিরীক্ষা → কোড ও ডেটা যাচাই → গণিত, অগ্রগতি ও সংস্করণ → শিক্ষার্থী ও রিপোর্ট → ভূমিকা ও নেটওয়ার্ক → বিল্ড, ব্রাউজার, পুনঃপরীক্ষা → ৩৬৫১ পুনরারম্ভ। আগে-পরে করা পরিমাপের ভিত্তি একই কম্পিউটারে পূর্বে সংরক্ষিত প্রাক-Coach বিল্ড ও এই অডিটের স্থানীয় বিল্ড।
- **কাঠামো** পাঠের সময় স্থানীয় গণনা। শুরু ও জমায় সার্ভার শিক্ষার্থী, প্রতিষ্ঠান, সক্রিয়তা, অধিকার, পাঠের ক্রম, সংস্করণ এবং জমা দেওয়া চাল যাচাই করে। কাঁচা গুটি স্পর্শ ডেটাবেসে লেখা হয় না। ক্লায়েন্ট সাহায্য লুকিয়েছে কি না স্বাধীনভাবে প্রমাণ করা যায় না। এই তথ্য শেখার জন্য, নিরাপদ পরীক্ষার স্কোর নয়।
- **সংরক্ষণ** আগের সংযোজনমূলক migration-এ institute.coachPolicy, coach_run, coach_guidance, coach_pass এবং সংশ্লিষ্ট key ও index রয়েছে। বর্তমান সংশোধনে নতুন migration লাগেনি। নীতি ও প্রমাণের বাড়তি ক্ষেত্র JSON-এ রাখা হয়েছে। আগের পরিচিত সাতটি v1 পাঠের নীতি চলে। সংস্করণ বদলালে পুনঃঅনুমোদন প্রয়োজন। প্রকাশের সময় কনটেন্ট বদলালে সংস্করণ বাড়াতে হবে। একই version নম্বর রেখে সম্পাদনা নিজে শনাক্ত হয় না।

## এবার যে ত্রুটিগুলো ঠিক হয়েছে

1. **পাঠক্রম ও যোগ্যতা** পূর্বশর্তের ক্রম, খালি লেখা, ভাঙা প্রদর্শনী ও অসমাপ্ত সূত্র যাচাই করা হয়। পুরোনো পরীক্ষামূলক উন্নত উদাহরণ শিক্ষার্থীর কনটেন্ট থেকে সরানো হয়েছে। গাণিতিক পরীক্ষা রয়ে গেছে। প্রশাসক সংস্করণ, প্রশ্ন, পদ্ধতি, ফলের ধাপ ও বাড়ির কাজ পর্যালোচনা করতে পারেন।
2. **প্রমাণ** নির্দেশিত অনুশীলন, নিজের প্রথম সাফল্য, ইশারা, সংশোধন, ব্যর্থ চেক ও দেখে করার পৃথক হিসাব। পুরোনো তথ্য ভাগ করে বানানো হয়নি। চলতি দক্ষতা কমলেও একই নীতিতে পাওয়া তৃতীয় তারা আর হারায় না। নীতি বা উপলব্ধ পাঠ বদলালে বর্তমান সারাংশ পুনর্গণনা হয়।
3. **ব্যক্তিগত পথ** একাধিক পুনরভ্যাসের মধ্যে স্বাধীন অনুপাত ও সাহায্য বিবেচনা। অ্যাডমিন ৫ অথবা ১০ মিনিট বাছতে পারেন। দ্বিতীয় অংশ প্রাসঙ্গিক পুরোনো পাঠ থাকলেই আসে। সাত ধাপের পর শিক্ষক পর্যালোচনার সংকেত দেওয়া হয়। আয়ত্ত ও বাস্তব অ্যাবাকাসে পর্যবেক্ষণ আলাদা।
4. **UI** স্বাগত, শেখানোর আলাদা মুখভঙ্গি, পথের অগ্রগতি, অর্জনের কারণ, ভুল ঠিক করার স্বীকৃতি, ইশারা/সাফল্যের সংক্ষিপ্ত গতি, পরের বোতামে কিবোর্ড ফোকাস, ওরিয়েন্টেশন বদলে অসম্পূর্ণ টান বাতিল ও ছোট ল্যান্ডস্কেপে ৪৮ পিক্সেল গুটি। বৈধ স্থানাধিকার ধরে রাখা হয়েছে।
5. **শব্দ ও পুনরুদ্ধার** মিউট খোলার পরে আগের মাত্রা ফেরে। কণ্ঠের গাণিতিক চিহ্ন বাংলা শব্দে পড়া হয়। পুরোনো অডিও ঘটনা বাতিল, জমার পরে সাফল্যের শব্দ ও মাইলফলকের ভিন্ন সুর। সময়ের ভগ্নাংশ আর প্রতিটি চালে হারায় না। পুরোনো/ক্ষতিগ্রস্ত ড্রাফটের কাঠামো পরীক্ষা, সংযোগ ও পুনরায় লগইনের বার্তা উন্নত।
6. **প্রতিবেদন** সাত দিনের নিজের চেষ্টা বনাম অন্যান্য কাজ, চার ক্যালেন্ডার মাসের নথিভুক্ত সক্রিয় দিন, পুরোনো সংস্করণ, গ্রুপের সাধারণ ভুল, বাস্তব যাচাই ও প্রতিষ্ঠানভিত্তিক সমষ্টি। প্রথম সেশন, প্রথম ২৪ ঘণ্টা, প্রথম সপ্তাহ, পরবর্তী ব্যবহার ও ২৮ দিনের পর্যবেক্ষণ পূর্ণ হলে চতুর্থ সপ্তাহের অংশগ্রহণ। এটি উন্নতির বা গ্রাহক ধরে রাখার নিশ্চয়তা দেয় না।
7. **Guardian** একযোগে নতুন কোড দেওয়ার সময় শিক্ষার্থীভিত্তিক লক। প্রাথমিক পরীক্ষায় কোড গৃহীত হলেও ফর্ম থেকে যাওয়ার ঘটনা দুবার মেলে। এখন একই উৎস যাচাই করে native POST → 303 → GET। ব্যক্তিগত cookie প্রয়োগের পর রিপোর্ট পড়া হয়। URL-এ কোড নেই। সেশন বন্ধ করলে সার্ভারের রেকর্ডও বাতিল হয়।

## যাচাইয়ের ফল

- [পরীক্ষা ও বিল্ডের সারাংশ](coach-evidence/audit/tests.txt) · সাধারণ Vitest ৭২২ পাস, ১৩৬ স্কিপ। ওই ১৩৬টি নতুন লোকাল ডেটাবেসে সাতটি সুইটে আলাদাভাবে পাস করেছে। Coach ৪, Student Practice ৩, Class Performance ১৫, Reports ১২, Group Assignments ২২, Homework Uploads ৩১ ও Flash Anzan ৪৯। Flash HTTP ৬৭/৬৭। পরবর্তী সংশোধনে সংশ্লিষ্ট ২০টি unit/component ও Coach DB ৪টি আবার চলেছে। পুনঃপরীক্ষা মোটের সঙ্গে যোগ করা হয়নি।
- TypeScript-এ Guardian route test-এর Response union নিয়ে দুটি ত্রুটি ধরা পড়ে। NextResponse পরীক্ষা যোগের পরে তিনটি route test ও tsc পুনরায় পাস। ESLint-এ ০ error, পুরোনো চার ফাইলে ৬টি warning। চূড়ান্ত Windows production build পাস। স্থানীয় কপিতে একাধিক lockfile-এর সতর্কতা, পুরোনো Browserslist এবং Windows-এ Linux Sharp trace বাদ। রানটাইম লগে pg-এর concurrent query deprecation, GLib/VipsInterpretation ও বিদ্যমান notification dedupeKey বার্তা দেখা গেছে। আলাদা regression ব্যর্থতা প্রমাণিত হয়নি। staging-এ পর্যবেক্ষণ প্রয়োজন।
- [ব্রাউজার লগ](coach-evidence/audit/acceptance.txt) · নতুন শিক্ষার্থী, ভুল, টান, কিবোর্ড, সাহায্য, অফলাইনে জমা ব্যর্থতা ও পুনরায় জমা, শিক্ষকের কাজ/মন্তব্য/নিশ্চিতকরণ, অভিভাবকের রিপোর্ট, বাতিল, ফ্ল্যাগ বন্ধ/চালু ও রুট সীমা। বন্ধ ফিচারে স্ট্রিমিং response ২০০ হলেও Coach UI অনুপস্থিত। সরাসরি সার্ভার নিষেধাজ্ঞা DB পরীক্ষায় আলাদা যাচাই করা হয়েছে।
- [সাতটি পাঠ](coach-evidence/audit/course.txt) · নতুন কৃত্রিম প্রোফাইলে প্রথম থেকে শেষ পর্যন্ত স্পর্শ অনুকরণ। তৃতীয় পাঠে তিন ইশারা ও প্রদর্শনের পরে নতুন চেষ্টা। Guardian পুনঃপরীক্ষায় ৮/৮ প্রবেশ ও বন্ধ। একবার লোড চলাকালে DOM-এ ১৪টি শিরোনাম পড়া গিয়েছিল। স্থিতিশীল দৃশ্যমান উপাদান ধরে আরও পাঁচবার ৭/৭ সঠিক। ব্যবহৃত কোড প্রত্যাখ্যাত। এই ফল পরিচয় যাচাইয়ের বাস্তব প্রক্রিয়া নিশ্চিত করে না।
- **ভিজ্যুয়াল ও অ্যাক্সেসিবিলিটি** Chrome/Windows-এ প্রথম পাতা, বোর্ড, সংশোধন, স্বাধীন প্রশ্ন, শেষ, দুই রড, ছোট dark স্ক্রিন ও Passport নমুনা দেখে পর্যালোচনা করা হয়েছে। ৩২০×৫৬৮-এ নিচের নিয়ন্ত্রণ স্ক্রল করে দেখতে হয়। বড় full-page capture-এ স্থির ডক মাঝখানে দেখা যেতে পারে। axe-এর নির্বাচিত WCAG A/AA নিয়মে পরীক্ষিত Coach, dialog, teacher/admin main ও Guardian main-এ violation পাওয়া যায়নি। ৩২০ পিক্সেলে ২০০% root font-এ dialog-এর বাড়তি প্রস্থ ০। এর ভিত্তিতে সার্বিক WCAG সনদ দাবি করা যাবে না।
- **ভলিউম** ৪৬-এ মিউট করে খুললে ৪৬ ফিরেছে। Web Audio oscillator চালু হওয়া, কৃত্রিম speech API-তে replay ও interruption এবং কণ্ঠ না পাওয়ার বাস্তব fallback দেখা হয়েছে। পরীক্ষিত Chrome-এ স্থানীয় বাংলা voice ০। প্রকৃত উচ্চারণ বা টোনের আরাম যাচাই হয়নি।

[নতুন ব্রাউজার রেকর্ডিং](../.data/finalqa/student-flow.webm) এই কম্পিউটারে git-ignored ফোল্ডারে আছে। স্থায়ী প্রমাণের ফোল্ডারে ২৮টি স্ক্রিনশট রয়েছে। [প্রথম দিন](coach-evidence/audit/home-view.png) · [দুই রড](coach-evidence/audit/places-0.png) · [সংশোধন](coach-evidence/audit/correction.png) · [প্রথম সাফল্য](coach-evidence/audit/completed.png) · [সাত পাঠ](coach-evidence/audit/graduate.png) · [অভিভাবক](coach-evidence/audit/guardian-dark.png) · [শিক্ষক](coach-evidence/audit/teacher.png) · [নীতি](coach-evidence/audit/admin.png)।

### লোকাল কপির অখণ্ডতা

৩৬৫১ ও ৫৬৪৭৪ কেবল 127.0.0.1-এ শোনে। ৩০০০ পোর্টের PID ৫৬৩২ অপরিবর্তিত। মূল ৭টি coach_run সারির তুলনামূলক fingerprint আগে-পরে একই। ৭টি ব্যবহারকারী রেকর্ড আছে। শুধু SwiftMath Local Lab চালু। Local Control বন্ধ। কোড-সংক্রান্ত ৪৩টি ফাইলের বাইট মিলিয়ে দেখা হয়েছে। পরীক্ষার পৃথক কপিতে নীতি বন্ধ ও চালুর পরীক্ষা হয়েছে। ম্যানুয়াল ডেটাবেসে প্রস্তুত ফল ছিল সাত পাঠ, ১৪/১৫, ১৪ তারা ও ১৪০ XP। নমুনা শিশুদের পাইলটের প্রমাণ হিসেবে গণ্য করা হয়নি।

## পরিমাপ

Windows-এ headless Chrome 159.0.8154.59 ও loopback production-mode build। [ফ্রেম ও প্রস্থ](coach-evidence/audit/matrix-retest.txt) · [দুই বিল্ডের মাপ](coach-evidence/audit/compare.txt)। ৩২০, ৩৬০, ৩৭৫, ৩৯০, ৪১৪, ৭৬৮, ১০২৪, ১৪৪০ ও ৭৪০×৩৬০-এ Home ও বোর্ডে অতিরিক্ত অনুভূমিক প্রস্থ ০। এক রডের গুটিতে ন্যূনতম ৪৮ CSS px। ৩২টি কৃত্রিম click থেকে পরবর্তী requestAnimationFrame-এ DOM অবস্থার পরিবর্তনের p95 ১৮ ms, সর্বোচ্চ ২০.৪ ms। ছোট নমুনায় ফ্রেম কলব্যাক প্রায় ৬০/সেকেন্ড। এটি পর্দার আসল pixel latency বা বাজেট ফোনের FPS নয়।

|পরিমাপ|আগের বিল্ড|পরের বিল্ড|
|---|---:|---:|
|Student Home script gzip|২৯২,৪০৩ B|২৯৩,১০০ B|
|Teacher Home script gzip|৪১৫,৬১৫ B|৪১৬,৩০০ B|
|Student Home loadEventEnd মধ্যক, ৫বার|২৬৮.৪ ms|২৫৯ ms|
|Teacher Home loadEventEnd মধ্যক, ৫বার|১৫৩.৭ ms|১৬৮.৬ ms|
|৩৯০ px-এ header / dock|৫৬ / ৬২ px|৫৬ / ৬২ px|

Coach Home ৩১০,৮৭৬ B। Student Home থেকে মোট script gzip-এ ১৭,৭৭৬ B বেশি। এটি route-unique chunk-এর সুনির্দিষ্ট মাপ নয়। JS ফাইল আলাদাভাবে gzip করে যোগ করা হয়েছে। দুটি Home-এই একটি করে অতিরিক্ত script tag দেখা গেছে। নিয়ন্ত্রিত নেটওয়ার্ক ছাড়া ছোট নমুনা থেকে গতিবৃদ্ধি বা রিগ্রেশন নেই বলা যায় না। পরীক্ষার সময় একবার নীতি বন্ধ করার পরীক্ষার সঙ্গে মাপজোখ একসঙ্গে চলায় বোর্ড খোলার পরীক্ষা থেমেছিল। আলাদাভাবে চালিয়ে ফল সংগ্রহ করা হয়েছে। Admin-এর একটি পরীক্ষায় লোডিং অবস্থায় একই select-এর দুটি DOM কপি ধরা পড়ে। পুনঃপরীক্ষায় লোড শেষ হওয়া এবং দৃশ্যমান নিয়ন্ত্রণ যাচাই করা হয়েছে।

## বাকি উন্নয়ন ও শিক্ষাক্রম

- **পাঠক্রম** এখন সাতটি শিক্ষার্থী-পাঠ। চার মাসের activity history থাকার অর্থ পূর্ণ চার মাসের পাঠক্রম দেওয়া নয়। ৫ ও ১০-এর পরিপূরক, carry, borrow, মিশ্র অপারেশন, মানসিক দৃশ্যকল্প, আঙুলের কৌশল ও উন্নত স্তরের ক্রম, উদাহরণ, বিকল্প সমাধান এবং আয়ত্তের মানদণ্ড শিক্ষককে দিতে বা অনুমোদন করতে হবে। এরপর নতুন version দিয়ে প্রশ্নভেদ, ভুলের ব্যাখ্যা, পুনঃচেষ্টা, মাসভিত্তিক পথ ও আপগ্রেড যাচাই লাগবে। অননুমোদিত পাঠের লক করা ভুয়া স্ক্রিন নেই।
- **প্রস্তুতির সেতু** সাতটির ডিজিটাল আয়ত্ত ও শিক্ষকের বাস্তব নিশ্চিতকরণ দেখায়। বর্তমান Practice/Flash/Exam যোগ্যতার নিয়ম বদলায় না। অনুমোদিত mapping ছাড়া স্বয়ংক্রিয় স্তর পরিবর্তন নেই। অ্যাডমিন অনুমোদনের বক্স প্রতিষ্ঠানের ঘোষণা, স্বাক্ষরিত শিক্ষক-অনুমোদনের প্রমাণ নয়।
- **উৎপাদনের আগে** বড় ক্লাসে সব শিক্ষার্থীর ইতিহাস পড়ার খরচ এবং দীর্ঘ সময়ের পুনর্গণনা প্রোফাইল করুন। আলাদা permission override, বহু শিক্ষক, প্রকৃত অনুমোদিত কনটেন্টের upgrade, slow connection, সেশন মেয়াদ, browser Back ও শেয়ার করা ডিভাইসের cache পরীক্ষা পুনরাবৃত্তি করুন। একই ট্যাবের সাময়িক draft-কে বহু ডিভাইসের সম্পূর্ণ offline sync ধরা যাবে না।
- **নকশা ও মানব পর্যবেক্ষণ** কমদামি Android, iOS Safari, installed PWA, keyboard, safe area, landscape, reduced motion, TalkBack/VoiceOver, ভিন্ন ব্র্যান্ডের কনট্রাস্ট, বড় বাংলা অক্ষর ও স্থানীয় কণ্ঠ। শিশুর প্রথম সাফল্য, সুরের আরাম, পিতামাতার বোঝা ও বাস্তব অ্যাবাকাসে স্থানান্তরের পাইলট বাকি। এই পরীক্ষাগুলোতে অনুমোদিত পদ্ধতির ত্রুটি বা গোপনীয়তা সমস্যা পেলে পাইলট থামাতে হবে।
- **পরবর্তী পদক্ষেপ** অনুমোদিত staging-এ ব্যাকআপ ফিরিয়ে দেখা, Linux build, migration, ফ্ল্যাগ বন্ধ অবস্থায় পুরোনো পোর্টাল পরীক্ষা, একটি অনুমোদিত প্রতিষ্ঠানে পর্যবেক্ষণ, প্রয়োজনে Coach বন্ধ ও পুরোনো বিল্ডে ফেরা। ইতিহাস মুছবেন না। লোকাল কপি ছাড়া কোনো production data, settings, commit, push বা deploy পরিবর্তন করা হয়নি।

## সোর্স ও প্রমাণের সূচি

<a id="ref-arch"></a>

**ARCH** · [README.md](../README.md) · [package.json](../package.json) · [prisma/schema.prisma](../prisma/schema.prisma) · [server/institute-branding.ts](../server/institute-branding.ts) · [প্রমাণ](coach-evidence/audit/tests.txt)

<a id="ref-nav"></a>

**NAV** · [components/nav/workspace-dock.tsx](../components/nav/workspace-dock.tsx) · [components/student/student-bottom-nav.tsx](../components/student/student-bottom-nav.tsx) · [app/teacher/page.tsx](../app/teacher/page.tsx) · [app/student/layout.tsx](../app/student/layout.tsx) · [প্রমাণ](coach-evidence/audit/compare.txt)

<a id="ref-entry"></a>

**ENTRY** · [app/student/page.tsx](../app/student/page.tsx) · [components/dashboard/student-dashboard.tsx](../components/dashboard/student-dashboard.tsx) · [components/smart-coach/entry.tsx](../components/smart-coach/entry.tsx) · [প্রমাণ](coach-evidence/audit/after-student.png)

<a id="ref-home"></a>

**HOME** · [components/smart-coach/coach.tsx](../components/smart-coach/coach.tsx) · [app/student/smart-coach/loading.tsx](../app/student/smart-coach/loading.tsx) · [app/student/smart-coach/not-found.tsx](../app/student/smart-coach/not-found.tsx) · [প্রমাণ](coach-evidence/audit/home-view.png)

<a id="ref-lesson"></a>

**LESSON** · [lib/smart-coach/lessons.ts](../lib/smart-coach/lessons.ts) · [প্রমাণ](coach-evidence/audit/course.txt)

<a id="ref-journey"></a>

**JOURNEY** · [components/smart-coach/journey.tsx](../components/smart-coach/journey.tsx) · [প্রমাণ](coach-evidence/audit/graduate.png)

<a id="ref-player"></a>

**PLAYER** · [components/smart-coach/player.tsx](../components/smart-coach/player.tsx) · [প্রমাণ](coach-evidence/audit/acceptance.txt)

<a id="ref-board"></a>

**BOARD** · [components/smart-coach/abacus.tsx](../components/smart-coach/abacus.tsx) · [components/smart-coach/abacus.test.ts](../components/smart-coach/abacus.test.ts) · [প্রমাণ](coach-evidence/audit/matrix-retest.txt)

<a id="ref-engine"></a>

**ENGINE** · [lib/smart-coach/abacus.ts](../lib/smart-coach/abacus.ts) · [lib/smart-coach/abacus.test.ts](../lib/smart-coach/abacus.test.ts) · [প্রমাণ](coach-evidence/audit/tests.txt)

<a id="ref-adapt"></a>

**ADAPT** · [lib/smart-coach/progress.ts](../lib/smart-coach/progress.ts) · [lib/smart-coach/audit.test.ts](../lib/smart-coach/audit.test.ts) · [প্রমাণ](coach-evidence/audit/tests.txt)

<a id="ref-report"></a>

**REPORT** · [components/smart-coach/passport.tsx](../components/smart-coach/passport.tsx) · [প্রমাণ](coach-evidence/audit/guardian-dark.png)

<a id="ref-pass"></a>

**PASS** · [app/guardian/page.tsx](../app/guardian/page.tsx) · [app/guardian/session/route.ts](../app/guardian/session/route.ts) · [server/coach-pass.ts](../server/coach-pass.ts) · [app/guardian/session/route.test.ts](../app/guardian/session/route.test.ts) · [প্রমাণ](coach-evidence/audit/acceptance.txt)

<a id="ref-db"></a>

**DB** · [server/smart-coach.ts](../server/smart-coach.ts) · [prisma/migrations/20261219010000_smart_coach/migration.sql](../prisma/migrations/20261219010000_smart_coach/migration.sql) · [server/smart-coach.integration.test.ts](../server/smart-coach.integration.test.ts) · [প্রমাণ](coach-evidence/audit/tests.txt)

<a id="ref-auth"></a>

**AUTH** · [lib/session.ts](../lib/session.ts) · [lib/permissions.ts](../lib/permissions.ts) · [app/student/smart-coach/page.tsx](../app/student/smart-coach/page.tsx) · [app/student/smart-coach/actions.ts](../app/student/smart-coach/actions.ts) · [প্রমাণ](coach-evidence/audit/acceptance.txt)

<a id="ref-teach"></a>

**TEACH** · [app/teacher/smart-coach/page.tsx](../app/teacher/smart-coach/page.tsx) · [app/teacher/smart-coach/actions.ts](../app/teacher/smart-coach/actions.ts) · [server/group-access.ts](../server/group-access.ts) · [প্রমাণ](coach-evidence/audit/teacher.png)

<a id="ref-admin"></a>

**ADMIN** · [app/admin/smart-coach/page.tsx](../app/admin/smart-coach/page.tsx) · [app/admin/smart-coach/actions.ts](../app/admin/smart-coach/actions.ts) · [app/admin/smart-coach/pass-control.tsx](../app/admin/smart-coach/pass-control.tsx) · [প্রমাণ](coach-evidence/audit/admin.png)

<a id="ref-act"></a>

**ACT** · [server/coach-activity.ts](../server/coach-activity.ts) · [প্রমাণ](coach-evidence/audit/tests.txt)

<a id="ref-style"></a>

**STYLE** · [components/smart-coach/coach.module.css](../components/smart-coach/coach.module.css) · [components/student/student-portal.css](../components/student/student-portal.css) · [প্রমাণ](coach-evidence/audit/board-dark-320.png)

<a id="ref-demo"></a>

**DEMO** · [app/coach-demo/page.tsx](../app/coach-demo/page.tsx) · [প্রমাণ](coach-evidence/audit/demo.png)

<a id="ref-mascot"></a>

**MASCOT** · [components/student/v6/bead-mascot.tsx](../components/student/v6/bead-mascot.tsx) · [প্রমাণ](coach-evidence/audit/completed.png)

<a id="ref-audio"></a>

**AUDIO** · [components/smart-coach/audio.ts](../components/smart-coach/audio.ts) · [প্রমাণ](coach-evidence/audit/acceptance.txt)

<a id="ref-flash"></a>

**FLASH** · [components/flash-anzan/flash-audio.ts](../components/flash-anzan/flash-audio.ts) · [scripts/test-flash-anzan-http.mjs](../scripts/test-flash-anzan-http.mjs) · [প্রমাণ](coach-evidence/audit/tests.txt)

<a id="ref-pwa"></a>

**PWA** · [lib/pwa-runtime-caching.ts](../lib/pwa-runtime-caching.ts) · [lib/pwa-runtime-caching.test.ts](../lib/pwa-runtime-caching.test.ts) · [প্রমাণ](coach-evidence/audit/tests.txt)

<a id="ref-unit"></a>

**UNIT** · [lib/smart-coach/audit.test.ts](../lib/smart-coach/audit.test.ts) · [lib/smart-coach/abacus.test.ts](../lib/smart-coach/abacus.test.ts) · [প্রমাণ](coach-evidence/audit/tests.txt)

<a id="ref-plan"></a>

**PLAN** · [docs/SMART_COACH_UI_UX_BN.md](../docs/SMART_COACH_UI_UX_BN.md) · [প্রমাণ](coach-evidence/audit/../../SMART_COACH_UI_UX_BN.md)

<a id="ref-test"></a>

**TEST** · [scripts/test-class-performance-db.mjs](../scripts/test-class-performance-db.mjs) · [docs/coach-evidence/audit/tests.txt](../docs/coach-evidence/audit/tests.txt) · [প্রমাণ](coach-evidence/audit/tests.txt)

<a id="ref-course"></a>

**COURSE** · [docs/coach-evidence/audit/course.txt](../docs/coach-evidence/audit/course.txt) · [docs/coach-evidence/audit/graduate.png](../docs/coach-evidence/audit/graduate.png) · [প্রমাণ](coach-evidence/audit/course.txt)

<a id="ref-vis"></a>

**VIS** · [docs/coach-evidence/audit/home-view.png](../docs/coach-evidence/audit/home-view.png) · [docs/coach-evidence/audit/board-dark-320.png](../docs/coach-evidence/audit/board-dark-320.png) · [docs/coach-evidence/audit/guardian.png](../docs/coach-evidence/audit/guardian.png) · [প্রমাণ](coach-evidence/audit/home-view.png)

<a id="ref-perf"></a>

**PERF** · [docs/coach-evidence/audit/matrix-retest.txt](../docs/coach-evidence/audit/matrix-retest.txt) · [docs/coach-evidence/audit/compare.txt](../docs/coach-evidence/audit/compare.txt) · [প্রমাণ](coach-evidence/audit/compare.txt)

<a id="ref-axe"></a>

**AXE** · [docs/coach-evidence/audit/acceptance.txt](../docs/coach-evidence/audit/acceptance.txt) · [প্রমাণ](coach-evidence/audit/acceptance.txt)
