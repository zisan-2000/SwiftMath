import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { describePracticeExpression, PracticeExpression } from "./practice-expression";

describe("practice expression presentation", () => {
  it.each([
    ["48 + 27 + 16", "48 + 27 + 16", "48 plus 27 plus 16"],
    ["17 − 34", "17 − 34", "17 minus 34"],
    ["17-34+5", "17 − 34 + 5", "17 minus 34 plus 5"],
    ["12 × 7", "12 × 7", "12 times 7"],
    ["144 ÷ 12", "144 ÷ 12", "144 divided by 12"],
    ["-8 - -3", "−8 − −3", "negative 8 minus negative 3"],
    ["48 + 27 − 16 + 10000000 + 2000000 + 32", "48 + 27 − 16 + 10000000 + 2000000 + 32", "48 plus 27 minus 16 plus 10000000 plus 2000000 plus 32"],
    ["(x + 2)² = ?", "(x + 2)² = ?", "(x + 2)² = ?"],
    ["দুই ও তিন যোগ করো", "দুই ও তিন যোগ করো", "দুই ও তিন যোগ করো"],
  ])("formats %s without changing its operands", (prompt, visual, spoken) => {
    expect(describePracticeExpression(prompt)).toEqual({ visual, spoken });
  });

  it("exposes one spoken expression to assistive technology", () => {
    expect(renderToStaticMarkup(createElement(PracticeExpression, { prompt: "5-8" })))
      .toBe('<span class="assessment-expression"><span class="sr-only">5 minus 8</span><span aria-hidden="true">5 − 8</span></span>');
  });
});
