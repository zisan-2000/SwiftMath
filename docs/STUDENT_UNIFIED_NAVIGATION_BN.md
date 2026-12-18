# SwiftMath — Student Header ও Bottom Navigation

১৮ ডিসেম্বর ২০২৬ · স্থানীয় Windows x64 · তুলনার ভিত্তি `7e0bbe1`

[আগে ও পরের Chrome screenshot gallery](./navigation-evidence/index.html) · [৩২০ পিক্সেলে আগে](./navigation-evidence/before-student-light-320.png) · [৩২০ পিক্সেলে পরে](./navigation-evidence/after-student-light-320.png)

## যে সমস্যাগুলো পাওয়া গিয়েছিল

Student-এর V4 shell, V5 mobile, V6 Home ও Homework stylesheet একই navigation-এর আলাদা মাপ ও style নির্ধারণ করছিল। Teacher ও Student দুই জায়গাতেই keyboard-এর জন্য viewport listener ছিল। Teacher V7-এর sticky topbar, স্পষ্ট brand, icon container ও selection indicator-কে ভিত্তি ধরা হয়েছে। AppShell, StudentPageShell ও TeacherAppShell-এ role, feature flag, sidebar, focus layout ও permissions-এর দায়িত্ব আগের জায়গাতেই আছে।

| স্থানীয় Chrome-এ Student | আগে | এখন |
| --- | --- | --- |
| Header, safe inset ছাড়া | ৬০ px | ৫৬ px |
| Mobile brand | ছোট লোগো, বড় page title | ৩২ px লোগো, প্রতিষ্ঠানের নাম, নিচে page title |
| Header controls | ৪৪ px, brand link প্রায় ২৬ px উঁচু | দৃশ্যমান control অন্তত ৪৮ × ৪৮ px |
| ৩২০–৩৭৫ px-এ dock | প্রায় ৭০.৫ px, Homework-এর শেষ অক্ষর পরের লাইনে | ৬২ px, পাঁচটি নাম এক লাইনে |
| ৩৯০–৭৬৮ px-এ dock | প্রায় ৬৪.৮ px | ৬২ px |
| ১০২৪ ও ১৪৪০ px | Sidebar | Sidebar এবং header-এ section ও বর্তমান page title |

| ৩২০ px, Light | আগে | পরে |
| --- | --- | --- |
| Header | ![পুরোনো Student header](./navigation-evidence/before-student-light-320-header.png) | ![নতুন Student header](./navigation-evidence/after-student-light-320-header.png) |
| Dock | ![পুরোনো Student dock](./navigation-evidence/before-student-light-320-dock.png) | ![নতুন Student dock](./navigation-evidence/after-student-light-320-dock.png) |

## বাস্তবায়ন ও ফাইল

- নতুন `components/nav/workspace-dock.tsx`-এ semantic navigation, DockIcon এবং keyboard listener ভাগ করা হয়েছে। Editable field-এ focus থাকলে, zoom ১ ও প্রস্থ অপরিবর্তিত অবস্থায় visual viewport ১২০ px-এর বেশি কমলে dock লুকায়। দুই field-এর মধ্যে focus সরলে পরের frame-এ আবার মাপা হয়। Unmount-এ listener ও pending frame সাফ হয়।
- নতুন `components/nav/workspace-navigation.css` ও `app/globals.css`-এ shared topbar, dock, safe-area, touch target, focus, reduced motion ও forced colours আছে। প্রতিটি role নিজস্ব surface, ink ও selected colour দেয়। `components/nav/brand.tsx` ও `components/nav/user-menu.tsx`-এ বিদ্যমান logo, institute name ও account menu ব্যবহার করা হয়েছে।
- `components/student/v4/student-header.tsx`, `student-navigation.tsx`, `student-shell.css` এবং `components/student/student-bottom-nav.tsx` Student-এর title, drawer, Back, unread count, exam indicator ও active route ধরে রাখে। `aria-current`, গাঢ় লেখা, মোটা icon stroke ও highlight একসঙ্গে নির্বাচন নির্দেশ করে। Flash চালু থাকলে পাঁচটি সরাসরি link, বন্ধ থাকলে চারটি।
- `components/student/v5/student-mobile.css`, `components/student/v6/home.css` ও `app/student/homework/homework-workspace.css` থেকে পরস্পরবিরোধী navigation style সরানো হয়েছে।
- `components/teacher/v7/app-shell.tsx`, `components/teacher/v7/navigation.tsx` ও `app/teacher/teacher-v7.css` shared presentation ব্যবহার করে। Teacher-এর section, permission filtering, More dialog ও browser history আলাদা রয়েছে।
- নতুন `components/nav/workspace-dock.test.ts`-এ চারটি regression test। Route config, authentication, API, schema, assessment, Flash sound বা scoring code বদলায়নি। নতুন dependency নেই।

## যাচাই ও সীমা

স্থানীয় PostgreSQL-এর পৃথক QA কপি, পরীক্ষামূলক account ও production build দিয়ে Chrome-এ পরীক্ষা হয়েছে। একই synthetic institute দিয়ে আগের ও পরের ছবি নেওয়া হয়েছে। [পরিমাপ ও browser check](./navigation-evidence/checks.json) · [দীর্ঘ নাম ও inset](./navigation-evidence/safe-area.png) · [হাই কনট্রাস্ট ও focus](./navigation-evidence/contrast.png) · [Global ranking ও Back](./navigation-evidence/global.png)

- **Accessibility** — প্রথম run-এ চারটি viewport-এই axe `label-content-name-mismatch` ধরেছিল। Student brand ও profile-এর দৃশ্যমান লেখাই এখন accessible name-এর অংশ। সংশোধিত build-এ header, quick navigation ও sidebar-এর দৃশ্যমান অংশে WCAG A/AA tag দিয়ে axe চালিয়ে ৩২০ light, ৩৯০ dark, ১০২৪ light ও ১৪৪০ dark-এ ০ violation, ০ incomplete। Icon-এর computed foreground ও background থেকে মাপা সর্বনিম্ন contrast ৫.০৫:১। এটি পুরো পোর্টালের WCAG সনদ নয়।
- **Automated** — নতুন চারটি test সহ ৭টি Vitest file-এ ৭৭/৭৭ পাস। Workspace dock, nav badges, Teacher V7 navigation, practice runner, Flash player, audio ও policy অন্তর্ভুক্ত। পুরো repository suite চালানো হয়নি।
- **Build** — স্বতন্ত্র TypeScript ও পূর্ণ ESLint পাস। ESLint-এ আগের ৬টি unused warning আছে `app/global-error.tsx`, `components/student/global-ranking-filters.tsx`, `components/ui/dropdown-menu.tsx`, `lib/default-question-bank.ts`-এ। Accessible name পরিবর্তনের পরে দুই ফাইলের lint, ৭৭টি test ও TypeScript-সহ Windows x64 production build আবার পাস। Build কপির ১৬টি পরিবর্তিত code/test file-এর hash মিলেছে। স্থানীয় nested build কপিতে Next একাধিক lockfile দেখেছে। Repository lockfile বদলায়নি।

- **Browser** — চূড়ান্ত build-এ Flash চালু রেখে ৩৮/৩৮ check পাস। Flash বন্ধ অবস্থায় প্রথম build-এ dock ও drawer-এর ২/২ পাস। Home, Practice, Flash Anzan, Homework, Ranking-এ সরাসরি click, current selection, sticky header ও শেষ content-এর ফাঁক পরীক্ষা হয়েছে। Drawer-এ Enter, Escape ও focus ফেরত, notification preview, profile-এ theme control, exam badge, global ranking-এর Back, ব্যক্তিগত page, Teacher More ও history পাস। ২৪ px top ও ৩৪ px bottom অনুকরণে header ৮০ px ও dock ৯৬ px। Keyboard simulation, forced colours এবং reduced motion পাস। Review ও Scheduled Exam-এর active layout, Flash prepare ও চলমান playback-এ সাধারণ navigation অনুপস্থিত। পরীক্ষামূলক Flash থেকে exit করলে সঠিক tab ফিরেছে।

- **মাপ ও ছবি** — ৩২০, ৩৬০, ৩৭৫, ৩৯০, ৪১৪, ৭৬৮, ১০২৪ ও ১৪৪০ px-এ দুই theme ও দুই role মিলিয়ে প্রতি build-এ ৩২টি layout মাপা হয়েছে। নতুন layout-এ page overflow, dock label overlap বা touch target ৪৮ px-এর নিচে পাওয়া যায়নি। ৩২০, ৩৯০, ৭৬৮ ও ১৪৪০ px-এর ছবি রাখা হয়েছে। প্রথমে কিছু screenshot-এ logo লোড শেষ হয়নি। শুধু নতুন build-এ decode-এর অপেক্ষা করলে Teacher-এর ৩৯০ light logo-য় ৩৩৮ pixel আলাদা ছিল। উভয় build-এ একইভাবে image decode-এর অপেক্ষা করে পুনরায় তুললে Teacher header ও dock-এর ১৪/১৪ জোড়ায় ০ pixel পার্থক্য। Mobile ও tablet-এ Teacher logo link-এর অদৃশ্য hit area ৩২ থেকে ৪৮ px উঁচু হয়েছে। গন্তব্য অপরিবর্তিত।

## হাতে পরীক্ষা

১. Student হিসেবে `/student` খুলে ৩২০ ও ৩৯০ px-এ লোগো, নাম, মেনু, bell ও profile দেখুন। মেনু খুলে Escape চাপলে focus মেনুতে ফেরার কথা। Profile থেকে theme বদলান।

২. Home, Practice, Flash Anzan, Homework ও Ranking চাপুন। প্রতিবার শুধু সঠিক ট্যাব নির্বাচিত হবে। পেজের শেষ action dock-এর আড়ালে থাকবে না। পরীক্ষার সুযোগ থাকলে Home-এ বিন্দু এবং unread থাকলে bell-এ সংখ্যা দেখুন।

৩. `/student/ranking/global` খুলে Back চাপুন। Institute ranking ফিরবে। Notifications, Get the app ও Account-এ hamburger থাকবে। Flash বন্ধ থাকা পরীক্ষামূলক পরিবেশে drawer ও dock দুটো থেকেই Flash বাদ যাবে।

৪. ফোনে কোনো editable field খুলে কিবোর্ড দেখান ও বন্ধ করুন। Dock লুকিয়ে আবার ফেরার কথা। লম্বা নাম, portrait/landscape এবং home indicator-এর ফাঁক দেখুন। ১০২৪ px থেকে sidebar ব্যবহার করুন।

৫. অনুমোদিত test account-এ Practice, Exam ও Flash playback খুলুন। Focus view-তে সাধারণ header ও dock আসবে না। চলমান graded attempt ছেড়ে পরীক্ষা করবেন না। Teacher হিসেবে `/teacher`-এ More খুলে browser Back চাপলে sheet বন্ধ হবে।

## সিদ্ধান্ত

**স্থানীয় পরিবর্তনটি UAT-এর জন্য GO। সরাসরি production release-এর জন্য এখনো NO-GO।** Chrome viewport-এ পরীক্ষা হয়েছে। আসল Android/iOS, installed PWA, system keyboard, notch, TalkBack/VoiceOver, দীর্ঘ session-এ audio ও বাস্তব ডিভাইসে layout shift আলাদাভাবে যাচাই বাকি। এই Windows build-এ Linux Sharp trace check skip হয়েছে। অনুমোদিত Linux build ও device QA শেষে release সিদ্ধান্ত নিন। Production data, environment বা deployment বদলানো হয়নি। Commit ও push করা হয়নি।
