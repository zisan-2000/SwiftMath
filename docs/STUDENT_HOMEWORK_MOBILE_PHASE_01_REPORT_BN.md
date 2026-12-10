# SwiftMath Student Homework — Mobile Phase 01

**তারিখ** ১০ ডিসেম্বর ২০২৬, ঢাকা  
**Baseline** `c2b8e20`  
**Scope** Student `/student/homework` এবং এর photo selection, upload feedback ও review viewer।

## অডিট

- **Mobile layout।** ৩৯০×৮৪৪ baseline-এ heading, section shortcuts, বড় deadline panel ও ধাপগুলোর পরে photo picker শুরু হয়েছে। ৩২০×৫৬৮-এ প্রথম ধাপের picker initial screen-এর নিচে ছিল। Active assignment, Upcoming ও ইতিহাসের তথ্য আগে থেকেই আছে। ঘনঘন ব্যবহৃত camera/gallery action-কে ওপরে আনার সুযোগ ছিল।
- **Photo selection।** আগের form-এ rear-camera input, device picker, local object-URL preview এবং explicit upload আছে। File-type feedback মূলত Upload চাপার পরে আসত। Timer সংক্রান্ত copy timer hide থাকা schedule-এর ক্ষেত্রেও দেখা যেত।
- **Upload ও সময়।** Browser metadata দিয়ে ticket নেয়, private Blob-এ সরাসরি transfer করে এবং server finalize করে। File signature, full decoder, SHA-256, ৮ MiB transfer cap, ৪০ MP pixel cap, transaction ও idempotency server-এ আছে। First photo সফলভাবে save হলে timer শুরু হয়। পরের ছবি কিছু দেরিতে এলে server সেটিকে late হিসেবেই রাখে। Due time পেরোলেও eligible assignment-এর existing late-submission policy প্রযোজ্য।
- **Response recovery।** আগের flow হারানো storage transfer response-এর পরে একই ticket finalize করতে পারত। Finalize response হারালে manual retry-এর মাধ্যমে সেই ticket পুনর্ব্যবহার করা যেত। Existing status API-তে committed submission ID পাওয়া গেলে একই interaction-এর মধ্যে ফল নিশ্চিত করার সুযোগ ছিল।
- **Review ও authorization।** Student history-এর photo link নতুন tab খুলত। Teacher workspace-এ reuse-যোগ্য dialog ছিল। Upload route session ও institute scope যাচাই করে। Private photo route student ownership ও teacher/admin scope যাচাই করে এবং no-store response দেয়। Archive, feedback, score, retention ও status transition rules server-এই থাকে।
- **PWA ও design system।** Student shell-এর bottom navigation, keyboard behavior ও private-route network-only policy reuse হয়েছে। Homework layout V4 semantic colors এবং opt-in V6 spacing, focus ও touch-target tokens ব্যবহার করে।

## বাস্তবায়ন

- Active assignment-এর title, level, status, Dhaka deadline এবং First Photo → Final Photo → Teacher Review ক্রম ছোট একটি card-এ আসে। প্রথম কাজের পাশে pending/locked/saved state লেখা আছে। Schedule ও history নিচে। Past-due ও resubmission feedback পরের কাজের পাশে দেখা যায়।
- Browser capture support থাকলে **Take first photo** বা **Take final photo** এবং আলাদা **Choose from gallery** আছে। Native picker থেকে ফিরে preview দেখা, retake, replace এবং remove করা যায়। Photo বেছে নিলেই upload হয় না। প্রথম ছবির জন্য workbook page প্রয়োজন।
- Photo নির্বাচনেই header থেকে file type চিহ্নিত হয়। Browser ভুল MIME পাঠালেও supported bytes শনাক্ত করা যায়। Preview object URL release হয়। বড় ছবির ক্ষেত্রে smaller file বা existing opt-in reduction-এর নির্দেশনা আসে। Compression off থাকলে original bytes রাখা হয়। HEIC/HEIF-এর local preview browser codec-এর ওপর নির্ভর করে। Crop, rotate ও blur detection যোগ করা হয়নি।
- Progress event পাওয়া গেলে byte-derived শতাংশ আসে। Event না এলে indeterminate progress থাকে। Pending photo ও ticket দিয়ে pause/retry করা যায়। Ambiguous finalization failure-এ signed-in status endpoint থেকে completed submission ID পাওয়া গেলেই success দেখায়। Server স্পষ্টভাবে reject করলে তার বার্তা দেখায়। Expired session-এ sign-in link আছে।
- Teacher ও Student একই accessible viewer ব্যবহার করেন। Back চাপলে viewer বন্ধ হয়। Image request ব্যর্থ হলে loading indicator-এর বদলে retry নির্দেশনা আসে। Server image endpoint ও permissions একই আছে।
- Form ও preview-এর নিচে scroll করার জায়গা আছে। Primary action-কে content-এর মধ্যে রাখা হয়েছে, যাতে dock বা mobile keyboard-এর পাশে দ্বিতীয় sticky action না থাকে।

## পরিবর্তিত ফাইল

- `app/student/homework/page.tsx`, `homework-workspace.css`, `loading.tsx` — assignment ordering-এর বিদ্যমান নিয়ম রেখে compact presentation, progress, history ও route skeleton।
- `components/homework/homework-photo-upload.tsx` — capture ও gallery controls, preview, selected-file validation, status, retry এবং Blob client-এর on-demand loading।
- `components/homework/homework-photo-viewer.tsx` — shared in-page private photo viewer-এ error state।
- `lib/homework-upload-client.ts` — bytes থেকে photo inspection ও existing upload ticket দিয়ে finalization confirmation।
- `components/homework/homework-photo-upload.test.ts` ও `lib/homework-upload-client.test.ts` — camera fallback, preview, error ও saved/pending ticket regression coverage।

এই phase-এ Prisma migration প্রয়োজন হয়নি। Student, Teacher ও Admin-এর existing service contracts এবং PWA service worker source একই আছে। Browser ও database verification শুধু synthetic data এবং private local storage ব্যবহার করেছে।

## Visual evidence

- [৩৯০ Light আগে](../.data/homework-mobile-phase01/screens/before-active-390-light.png) · [পরে](../.data/homework-mobile-phase01/screens/after-active-390-light.png)
- [৩২০ Dark আগে](../.data/homework-mobile-phase01/screens/before-active-320-dark.png) · [পরে](../.data/homework-mobile-phase01/screens/after-active-320-dark.png)
- [Preview আগে](../.data/homework-mobile-phase01/screens/before-preview-390-light.png) · [পরে](../.data/homework-mobile-phase01/screens/after-preview-390-light.png)
- [Feedback আগে](../.data/homework-mobile-phase01/screens/before-reviewed-390-light.png) · [পরে](../.data/homework-mobile-phase01/screens/after-reviewed-390-light.png)
- [Empty আগে](../.data/homework-mobile-phase01/screens/before-empty-390-light.png) · [পরে](../.data/homework-mobile-phase01/screens/after-empty-390-light.png)
- [Final Photo pending আগে](../.data/homework-mobile-phase01/screens/before-final-pending-390-light.png) · [পরে](../.data/homework-mobile-phase01/screens/after-final-pending-390-light.png)
- [Uploading আগে](../.data/homework-mobile-phase01/screens/before-uploading-390-light.png) · [পরে](../.data/homework-mobile-phase01/screens/after-uploading-390-light.png)
- [Upload failure আগে](../.data/homework-mobile-phase01/screens/before-upload-failure-390-light.png) · [পরে](../.data/homework-mobile-phase01/screens/after-upload-failure-390-light.png)
- [Submitted আগে](../.data/homework-mobile-phase01/screens/before-submitted-390-light.png) · [পরে](../.data/homework-mobile-phase01/screens/after-submitted-390-light.png)

## যাচাই

- **Responsive।** ৩২০×৫৬৮, ৩৬০×৬৪০, ৩৭৫×৬৬৭, ৩৯০×৮৪৪, ৩৯৩×৮৫২, ৪১২×৯১৫, ৪৩০×৯৩২, ৭৬৮×১০২৪, ১০২৪×৭৬৮, ১৪৪০×৯০০ এবং ৮৪৪×৩৯০ landscape-এ Light ও Dark মিলিয়ে ২২টি authenticated viewport case। Horizontal overflow শূন্য। ৩৯০×৮৪৪-এ প্রথম action y≈৩৯৬ px। ৩২০×৫৬৮-এ action শেষ হয় y≈৪৯৬, dock শুরু হয় y≈৪৯৭। ৩২০ px-এর প্রাথমিক run-এ dock action-এর শেষ অংশ ঢেকেছিল। Compact deadline ও stepper দিয়ে সমাধান হয়েছে। [Baseline](../.data/homework-mobile-phase01/before.json) · [Final matrix](../.data/homework-mobile-phase01/after.json)
- **Automated accessibility।** ৩৯০×৮৪৪ Light ও Dark active state-এর দুইটি axe run-এ কোনো violation নেই। `prefers-reduced-motion`-এ pressing animation এবং route skeleton pulse বন্ধ থাকে। App alert ও upload status-এর আলাদা live regions আছে। এই ফল WCAG conformance-এর পূর্ণ প্রমাণ হিসেবে ধরা হয়নি।
- **Keyboard ও text scaling।** ৩২০ পিক্সেলে Workbook page field থেকে Tab দিয়ে gallery button-এ যাওয়া, Enter দিয়ে button activation এবং ২০০% root text size-এ document ও Homework content reflow যাচাই হয়েছে। বড় text-এ gallery ও photo button-এর intrinsic width আগে layout ছাড়িয়ে যাচ্ছিল। Grid ও button wrapping সংশোধনের পর content width এবং scroll width সমান। [Keyboard ও reflow](../.data/homework-mobile-phase01/accessibility-interaction.json)
- **Lint ও unit।** ESLint ০ error, ৬টি পূর্ববর্তী warning। ৬২১ unit/regression pass, ১৩০ configured skip, ০ fail। [ESLint](../.data/homework-mobile-phase01/lint.log) · [Vitest](../.data/homework-mobile-phase01/unit.log)
- **Isolated PostgreSQL।** ৩১ পাস, ০ fail। First photo ছাড়া timer শুরু হয় না, duplicate ও concurrent finalize একটি record রাখে, due date ও lateness server নির্ধারণ করে, rejected file ও expired ticket save হয় না, session/CSRF এবং cross-student/cross-institute access প্রত্যাখ্যান হয়। Migration fixture-এর পুরোনো submission fingerprint অপরিবর্তিত। [PostgreSQL suite](../.data/homework-mobile-phase01/db-tests.log)
- **TypeScript ও production build।** Next.js-এর TypeScript gate ও production build Windows-এ পাস করেছে। Linux x64 Sharp trace check এই host-এ configured skip। [Build log](../.data/homework-mobile-phase01/build.log)
- **PWA HTTP smoke।** Local production build-এর manifest, service worker endpoint ও login entry যাচাই হয়েছে। [PWA smoke](../.data/homework-mobile-phase01/pwa.log)
- **Browser workflow।** Android UA-তে rear-camera capture attribute ও gallery fallback, unsupported ও oversized file, preview, retake, removal, slow First Photo transfer, repeated submit, server timer ও reload পরীক্ষা হয়েছে। Corrupt image server-এ reject হয়েছে। Offline অবস্থায় submit আটকে গেছে, preview ছিল। আলাদা test-এ final transfer fail করে retry এবং successful finalize response ইচ্ছাকৃতভাবে হারিয়ে ticket status দিয়ে পুনরুদ্ধার হয়েছে। PostgreSQL-এ একই attempt late হিসেবে একবার save হয়েছে। Teacher viewer-এ photo খুলে ৯/১০ ও comment save করা হয়েছে। Student একই feedback পেয়েছে। Browser Back-এ viewer বন্ধ হওয়ার পরে focus ও history filter ঠিক ছিল। অন্য Student-এর private photo request 404 হয়েছে। [Browser run](../.data/homework-mobile-phase01/final-flow.log) · [Review ও private viewer](../.data/homework-mobile-phase01/review-verified.json) · [Viewer screenshot](../.data/homework-mobile-phase01/screens/after-private-photo-viewer-390-light.png)

## স্থানীয় performance ও bundle

একই synthetic fixture ও machine-এ ৩৯০×৮৪৪ Chromium, ৪× CPU slowdown, ১২৫ ms latency এবং ২.৫ Mbps download দিয়ে production builds তুলনা করেছি। প্রতি build-এ প্রথম run বাদ দিয়ে পরের তিনটি warm load মাপা হয়েছে। Median LCP **৫৮০ → ৪৯৬ ms**, median TTFB **১৪৮ → ১৩৫ ms**, এবং তিনটি load-এই CLS **০ → ০**। এগুলো viewport emulation ও CPU throttling দিয়ে পাওয়া স্থানীয় নম্বর। [Local measurements](../.data/homework-mobile-phase01/performance.json)

স্থানীয় production output-এর route manifest থেকে unique initial chunks-এর gzip হিসাব। Blob SDK এখন Blob transfer প্রয়োজন হলে আলাদা chunk হিসেবে load হয়। Transfer-এর সময় সেই chunk-এর bytes এখনও প্রয়োজন হয়।

| Route | আগে | পরে | পরিবর্তন |
|---|---:|---:|---:|
| Initial JS | 157,884 B | 126,632 B | −31,252 B |
| Initial CSS | 33,336 B | 34,293 B | +957 B |

এগুলো field traffic-এর network transfer size নয়। [Bundle report](../.data/homework-mobile-phase01/bundle.json)

Synthetic বড় worksheet PNG-এর উৎস ৮৩৫,২৮৪ bytes ছিল। Opt-in compression-এ server যে photo গ্রহণ করেছে সেটি ১০৯,৬২৮ bytes, প্রায় ৮৭% কম। Genuine handwriting-এর বিভিন্ন পাতায় একই সাশ্রয় বা পাঠযোগ্যতা এই এক fixture দিয়ে নির্ধারণ করা যায় না। [Compression evidence](../.data/homework-mobile-phase01/review-verified.json)

## Evidence-based score

| বিভাগ | মূল্যায়ন | প্রমাণ |
|---|---:|---|
| Mobile-first layout | 14 / 15 | ২২ viewport case এবং dock clearance |
| Premium visual design | 13 / 15 | Light/Dark active card, compact status এবং preview comparison |
| Information hierarchy | 9 / 10 | First/Final action সামনে, Schedule ও History নিচে |
| Camera ও photo | 13 / 15 | Browser file chooser, retake, replace, preview ও explicit confirmation |
| Upload reliability | 14 / 15 | Database ও browser retry, duplicate prevention ও server confirmation |
| Accessibility | 8 / 10 | axe, keyboard ও ২০০% text reflow। Assistive technology QA বাকি |
| Performance | 8 / 10 | Initial JS কমেছে। Production field ও low-end device measurement বাকি |
| Native PWA experience | 3 / 5 | Browser emulation ও existing PWA integration। Installed-device evidence বাকি |
| Code quality | 5 / 5 | Existing API, schema, scoped tokens ও regression coverage reuse |
| **মোট** | **87 / 100** | **৯৬–৯৮ লক্ষ্য যাচাই হয়নি** |

## Release notes

- **Pending Physical Device Verification।** আসল Android Chrome ও installed PWA, iOS Safari, rear-camera permission denied/unavailable UI, native keyboard, Android gesture insets, VoiceOver/TalkBack এবং OS background/resume অবস্থায় upload পরীক্ষা বাকি। Chromium device emulation-এ native picker-এর পরিবর্তে browser file chooser exercise করা হয়েছে।
- **Private storage।** Browser-এর end-to-end photo save স্থানীয় private filesystem transport-এ হয়েছে। Production build-এর নতুন SDK chunk ও existing authorization paths unit/integration-এ covered। আলাদা staging private Blob store-এ real mobile transfer ও handwriting readability যাচাই বাকি।
- **Limits।** অসম্পূর্ণ ছবি browser-এর memory-তে থাকে। Reload বা tab বন্ধ হলে original photo আবার select করতে হতে পারে। Browser storage-এ কেবল recoverable ticket metadata রাখা হয়। Session expiry unit ও integration-এ পরীক্ষা হয়েছে। Native picker cancel, resuming from OS background, এবং tab ছাড়ার সময় upload interruption-এর পূর্ণ browser/device matrix বাকি। Production 75th-percentile LCP, INP ও CLS মাপা হয়নি।
- **Verdict — CONDITIONALLY READY।** Local build ও synthetic-data functional, responsive ও permission gates সম্পন্ন। Physical camera, installed PWA এবং private Blob staging check release verification-এর বাকি অংশ।
