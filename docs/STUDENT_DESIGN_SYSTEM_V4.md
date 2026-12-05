# SwiftMath Student Portal V4 design system

## Design intent

Make the next useful step clear, help the student concentrate on mathematics, and make genuine progress easy to read. Give orientation screens room for play and artwork. On timed work, let the expression, input and remaining time carry the visual hierarchy. Give students a specific action after a setback, such as reviewing a signed term or retrying an interrupted upload.

## Research applied to SwiftMath

- Apple’s guidance favours legible interfaces and literal labels. V4 pairs status colour with text and uses a labelled, bounded measure for progress. [Apple accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility) · [Apple writing](https://developer.apple.com/design/human-interface-guidelines/writing) · [Apple activity rings](https://developer.apple.com/design/human-interface-guidelines/activity-rings)
- Duolingo demonstrates how a clear ordered path removes uncertainty about what to do next. SwiftMath uses the ready, complete and locked states to explain the path through skills. [Duolingo learning path](https://blog.duolingo.com/new-duolingo-home-screen-design/)
- Brilliant makes the mathematical interaction central. V4 demonstrates the same signed-arithmetic task in each design and separates solving from navigation. [Brilliant](https://brilliant.org/faq/)
- Khan Academy makes mastery a curriculum outcome. A future SwiftMath mastery indicator should require an existing, verified achievement or progression measure. [Khan Academy course mastery](https://support.khanacademy.org/hc/en-us/articles/360014675332-Which-Khan-Academy-courses-have-Mastery-enabled)
- Linear shows how reducing visual noise makes dense work easier to scan. V4 uses quiet navigation and different densities for the study space and history rows. [Linear UI redesign](https://linear.app/now/how-we-redesigned-the-linear-ui)
- Headspace illustrates the value of warm, simple shapes. V4’s abacus, worksheet, devices and graph illustrations depict objects related to the task. [Headspace visual reference](https://get.headspace.com/hubfs/Headspace_The%20value%20of%20investing%20in%20mental%20health%20and%20mindfulness.pdf?hsLang=en#page=10)
- Mathletics uses recognisable milestones to acknowledge effort and achievement. V4 displays the rule for earning each sample badge. [Mathletics for students](https://www.mathletics.com/en/for-students/)

## Independent audit of V3

An authenticated synthetic Student session opened all 11 routes in local Chromium. Each was checked at nine viewport widths in both themes. The gallery has 66 full-page captures at 390, 768 and 1440 px. Light and dark were applied directly to the document for these captures. The synthetic practice and Flash URLs showed saved results. A live practice-player interaction is available in the V4 prototype.

| Route | Observed strength | Design opportunity |
|---|---|---|
| `/student` | One clear practice action and a recognisable abacus | Mobile installation and Flash actions precede the primary greeting. Move secondary actions farther from the first study decision. |
| `/student/practice` | Standard mode dominates and pass requirements are visible | Visually distinguish mode intent and put the level context alongside the decision. |
| `/student/practice/[sessionId]` | Result and evidence are easy to find | Make the next action and answer review more specific. Maintain a small, stable focus surface for live questions. |
| `/student/flash-anzan` | Signed-number illustration explains the genre | Group upcoming assignments and attempt history by actionable status. |
| `/student/flash-anzan/[attemptId]` | Saved result is distinguished from playback | Demote sound and fullscreen after a result. Give live terms their own stage. |
| `/student/homework` | Deadline, number and photo entry are visible | Reduce the amount a learner has to scan before the active step. Attach feedback and older attempts to the assignment. |
| `/student/ranking` | Personal qualification precedes standings | Use a compact filter summary and a readable standing row. |
| `/student/ranking/global` | Selected curriculum step has context | Make the selected step and qualification rule easier to scan, especially on phones. |
| `/student/notifications` | Unread status is explicit | Separate unread work from secondary filters so messages appear earlier on mobile. |
| `/student/help/install` | Device steps are paired with a purpose-built illustration | Give instructions and install state precedence on small screens. |
| `/account` | Profile and security groups are clear | Reduce repeat borders and use a simple settings list for quick scanning. |

V3 already has useful task-specific layouts and consistent typography. The same surface treatment across unrelated screens and long first folds on a few mobile screens limit the distinction between study, operations and settings. Text contrast is coherent in the reviewed dark screenshots. That visual observation covers those states only.

## Concept evaluation

Open the concept studies and select **Journey** or **Practice** inside each one. The same sample expression and interaction make the four directions comparable. Each variant includes an earned achievement, a brand slot and a sample input. Compare the browser captures in the [local gallery](../.data/student-v4/index.html).

**A · Premium Learning Studio.** Warm paper, Georgia display, gently squared surfaces, and a wide lead column followed by a weekly journal. The orbit-like illustration leaves the headline ample space. The large editorial lead pushes the journal down the phone screen.

**B · Gamified Learning World.** Mint canvas, rounded system display, connected artwork and a selectable learning trail. The progress story is easiest to grasp in this variant. The art and trail require more vertical space when stacked, and showing the full path early needs useful real progression data.

**C · Modern Mathematics Studio.** Blue ink, a tighter grid, Geist Mono display, a geometric study and a separate equation strip. It gives signed numbers a distinct identity. Long mono headings wrap earlier, and the technical tone is less welcoming to some younger learners.

**Recommended · Mathematics Atelier.** A uses asymmetry to prioritise the next activity. C supplies the abacus geometry and precise numeric workspace. B contributes the path and a clear reason for each earned badge. The Atelier keeps its dashboard heading in Geist and reserves editorial serif emphasis for orientation. Limit artwork to orientation, explanation and results so it cannot compete with a live question. Use explicit real progression measures when migrating.

### Weighted design review

Scores are comparative design judgements, separate from automated accessibility and layout checks.

| Category | Weight | A | B | C | Atelier | Evidence |
|---|---:|---:|---:|---:|---:|---|
| Visual craftsmanship | 15 | 14 | 12 | 13 | 14 | Desktop compositions show intentional alignment. B has more competing shapes. |
| Originality and brand | 15 | 11 | 12 | 14 | 14 | The equation grid and abacus assign the strongest meaning to the artwork. |
| Typography | 10 | 9 | 8 | 8 | 9 | A leads expressively. C's monospace wraps earlier. Atelier uses prose and numerals for different jobs. |
| Information hierarchy | 10 | 9 | 8 | 9 | 9 | A, C and Atelier have a direct practice action. B leads with the path. |
| Illustration | 10 | 8 | 9 | 9 | 9 | Beads, operators and connected nodes visibly describe the subject. |
| Component consistency | 10 | 8 | 8 | 9 | 9 | Shared actions, fields, state words and achievement patterns persist across variants. |
| Responsive experience | 10 | 8 | 8 | 8 | 9 | Mobile captures show art and secondary detail moving below the next action, with B's full path requiring more scrolling. |
| Accessibility | 10 | 8 | 8 | 8 | 8 | Shared controls and automated scans give the same starting evidence. Physical device and screen-reader testing remains. |
| Motion and interaction | 5 | 4 | 4 | 4 | 4 | Each practice study supports the same controls. Motion avoids repeating or timed distraction. |
| Efficiency | 5 | 5 | 4 | 5 | 5 | Inline SVG, system and existing fonts, CSS motion. A low-end device profile remains. |
| **Total** | **100** | **84** | **81** | **87** | **90** | **Advance Atelier to stakeholder review.** |

## Foundations

- **Colour.** `--v4-canvas`, `--v4-surface`, `--v4-raised`, `--v4-ink`, `--v4-muted`, `--v4-line`, `--v4-action`, `--v4-focus` and paired semantic foregrounds. The Atelier light canvas is `#f7f7fb` with `#1c1930` ink. The dark canvas is `#191726` with `#fbf8ff` ink. Mint means learning or confirmed success, gold means an achievement or time-sensitive state, and rose indicates a problem. Supplement each with plain language. Chart ink is its own theme token.
- **Branding.** Institute colour feeds a tint and action pair. Light uses 32% brand mixed with a fixed dark base, with white action text. Dark uses 24% brand mixed with a fixed pale base, with dark action text. The concept base is the fallback. The mark has a fixed-size slot for custom artwork. The showcase demonstrates six synthetic extreme palettes and initial-based marks. Actual institute logo resolution stays with the existing app.
- **Type.** Reuse the app’s Geist Sans and Geist Mono. Georgia provides editorial contrast in Experiment A and the Atelier overview. A rounded system stack supports Experiment B. Plus Jakarta Sans was considered for a softer display style. Reusing Geist avoids an additional font asset and gives signed terms familiar shapes. Numeric figures, equations, timers and results use stable tabular alignment. A Bengali specimen exercises fallback to installed Noto Sans Bengali or system fonts. Use the device matrix to confirm glyphs before rollout. [Geist typography](https://vercel.com/geist/typography)
- **Hierarchy.** Use fluid display and heading sizes, running text at 1 rem, compact supporting text, and visible control labels. Keep exam and Flash values large using the numerical face and reserved heights. Do not use continuous animation for the clock or equation.
- **Layout.** Use the 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80 and 96 px scale. Workbench gutters are fluid. The content maximum is 90 rem and the focus workspace is 44 rem. A local 390 px preview and a container breakpoint below 620 px allow the sample layout to stack independently of the shell. The small shell uses a scrolling section strip and respects the safe area in navigation and sheets.
- **Surface and focus.** Use one muted 1 px divider for necessary separation, flat surfaces for reading and stronger separation for overlays. Radius follows the concept. The focus ring uses a 2 px outline with a 3 px offset. Primary controls and individual action targets aim for at least 44 px. Compact choice inputs receive a labelled touch area.

## Composing features

- **Home and practice.** Place the next action first, followed by the path and weekly activity. Show level, mode and lock reason as text. Use a dedicated practice player and one compact question navigator.
- **Assessment.** Prioritise the equation, signed answer, timer and answered count. Tie validation to the field. Offer readable submission, recovery and result states. Display actual attempt data when integrated.
- **Flash Anzan.** Give each signed term one large stage. Keep preparation, playing, answer, interruption and result explicit. Sound is opt-in and fullscreen failure gets a visible message.
- **Homework.** Put deadlines and next upload above attempt history. Label the two photos separately, report progress and offer a specific retry. Keep teacher feedback beside the submitted attempt.
- **Rankings.** Start with qualification or personal standing. Use labelled scope and period filters and show the current student in the podium or list. Institute and global standings represent different sets of qualifying learners.
- **Navigation and settings.** Use persistent desktop navigation, a safe-area-aware dock and a small focus header. A drawer and profile or inbox panel keep mobile chrome compact. Group account sections by purpose.
- **Illustration.** Use the SVG library for orientation and explanations. The welcome abacus, practice geometric models, sequenced terms, worksheet, achievement, ranking, empty, success and install illustrations are independent specimens. Hide decorative SVG from assistive technology and expose the real status as text.

## Motion and accessibility

Use 120 ms press, 180 ms feedback, 240 ms surface, 480 ms progress and 700 ms reward tokens. Use the shared ease-out curve, short state changes and explicit feedback. Keep work areas still while numbers change. Listen to both the browser’s reduced-motion preference and the workbench control.

Target WCAG 2.2 AA. Verify body text at 4.5:1 and large text at 3:1. Test names and validation relationships, status announcements, visible focus, redirecting focus after a section changes, keyboard escape and focus restoration in overlays, 320 px reflow and dark theme. Automated axe checks and keyboard smoke are evidence for the tested states. Screen-reader output, text zoom, real mobile browsers and low-end performance require separate manual testing.

## Technical architecture

The server entry is `app/dev/design-system/student-v4/page.dev.tsx`. Next enables that suffix only in development, with a runtime check as a second guard. Components and styles live in `components/student/v4` and use its scoped CSS and typed props. Existing Button, Input and Radix dialog resources are reused. Data and seconds in the lab are synthetic and browser-local. No client action in the lab posts to a homework or exam API.

Run `npm run dev` and open `http://localhost:3000/dev/design-system/student-v4`. To compare screenshots offline, open `.data/student-v4/index.html`. Mark the visual approval in the design review before starting the Student app-shell and route migration.
