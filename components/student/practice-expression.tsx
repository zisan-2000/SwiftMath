const operators = {
  "+": { glyph: "+", spoken: "plus" },
  "-": { glyph: "−", spoken: "minus" },
  "−": { glyph: "−", spoken: "minus" },
  "×": { glyph: "×", spoken: "times" },
  "*": { glyph: "*", spoken: "times" },
  "÷": { glyph: "÷", spoken: "divided by" },
  "/": { glyph: "/", spoken: "divided by" },
};

export function describePracticeExpression(prompt: string) {
  const source = prompt.trim();

  // Generated arithmetic and equivalent integer expressions from the bank.
  // Custom prompts keep their original text, including unfamiliar notation.
  if (!/^[+−-]?\d+(?:\s*[+−×*÷/-]\s*[+−-]?\d+)*$/u.test(source)) {
    return { visual: prompt, spoken: prompt };
  }

  const first = source.match(/^[+−-]?\d+/u)![0];
  const visual = [first.replace("-", "−")];
  const spoken = [spokenNumber(first)];
  for (const [, symbol, operand] of source.slice(first.length).matchAll(/([+−×*÷/-])\s*([+−-]?\d+)/gu)) {
    const operator = operators[symbol as keyof typeof operators];
    visual.push(operator.glyph, operand.replace("-", "−"));
    spoken.push(operator.spoken, spokenNumber(operand));
  }
  return { visual: visual.join(" "), spoken: spoken.join(" ") };
}

function spokenNumber(value: string) {
  if (/^[−-]/u.test(value)) return `negative ${value.slice(1)}`;
  return value.startsWith("+") ? `positive ${value.slice(1)}` : value;
}

export function PracticeExpression({ prompt }: { prompt: string }) {
  const { visual, spoken } = describePracticeExpression(prompt);
  return (
    <span className="assessment-expression">
      <span className="sr-only">{spoken}</span>
      <span aria-hidden="true">{visual}</span>
    </span>
  );
}
