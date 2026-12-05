export const concepts = {
  studio: {
    name: "Mathematics Atelier",
    short: "Recommended",
    headline: "Make numbers feel natural.",
    description: "Editorial calm, abacus geometry and a clear next step. Recognise effort at meaningful milestones.",
    typography: "Geist with editorial serif accents",
    base: "#5749b6",
  },
  editorial: {
    name: "Premium Learning Studio",
    short: "Concept A",
    headline: "A little better at maths, every day.",
    description: "An asymmetric workspace with an expressive lead story, open margins and a compact learning journal.",
    typography: "Georgia display · Geist body",
    base: "#75503c",
  },
  journey: {
    name: "Gamified Learning World",
    short: "Concept B",
    headline: "Find your next stepping stone.",
    description: "A connected learning path with tangible checkpoints and earned badges. Quiet colours leave room for play.",
    typography: "Rounded system display · Geist body",
    base: "#23745e",
  },
  mathematics: {
    name: "Modern Mathematics Studio",
    short: "Concept C",
    headline: "See the structure.",
    description: "A precise working grid, large signed numbers and visual models built from beads, vectors and operators.",
    typography: "Geist Mono display · Geist body",
    base: "#395296",
  },
} as const;

export type Concept = keyof typeof concepts;
export const brandPalettes = {
  concept: { name: "Concept palette", value: "" },
  white: { name: "White", value: "#ffffff" },
  lime: { name: "Lime", value: "#a2ed24" },
  yellow: { name: "Yellow", value: "#ffd329" },
  navy: { name: "Dark blue", value: "#091653" },
  red: { name: "Red", value: "#dc2929" },
  purple: { name: "Purple", value: "#7811c5" },
} as const;
export type Brand = keyof typeof brandPalettes;
