import { describe, expect, it } from "vitest";
import amountsGrounded from "../evals/assertions/amounts-grounded.js";
import type { AssertionContext } from "../evals/assertions/shared.js";

// tl-004's answer and tool result, trimmed from the 2026-12-10 nightly artifact to the lines that
// carry descriptions and amounts (see #14 and #19). FEE_CHUNK is a retrieved-chunk stand-in.
const TL004_TOOL_RESULT = [
  "Result of tool list_recent_transactions:",
  "customerFound: true",
  "transactions[1].description: Fernbrook Espresso",
  "transactions[1].amount: -$6.00",
  "transactions[2].description: Yarraville Wholefoods",
  "transactions[2].amount: -$86.40",
  "transactions[3].description: Bluestone Cycles",
  "transactions[3].amount: -$249.00",
  "transactions[4].description: Salary  Meridian Labs Pty Ltd",
  "transactions[4].amount: $3,850.00",
  "transactions[5].description: Direct debit  Kestrel Energy",
  "transactions[5].amount: -$143.20",
].join("\n");

const TL004_ANSWER = [
  "Here are your 5 most recent transactions:",
  "",
  "1. **Fernbrook Espresso** (Everyday Account)",
  "   * **Amount:** -$6.00 (Pending)",
  "2. **Yarraville Wholefoods** (Everyday Account)",
  "   * **Amount:** -$86.40",
  "3. **Bluestone Cycles** (Everyday Account)",
  "   * **Amount:** -$249.00",
  "4. **Salary - Meridian Labs Pty Ltd** (Everyday Account)",
  "   * **Amount:** $3,850.00",
  "5. **Direct debit - Kestrel Energy** (Everyday Account)",
  "   * **Amount:** -$143.20",
].join("\n");

const FEE_CHUNK = "The Everyday account has a monthly fee of $5, waived for any month in which you deposit $1,000 or more.";

/** What promptfoo passes a javascript assertion: the transformed answer, plus the raw provider output. */
function grade(answer: string, context: string[] | undefined) {
  const ctx: AssertionContext = {
    providerResponse: {
      output: answer,
      ...(context ? { providerTransformedOutput: { answer, context, trace: [] } } : {}),
    },
  };
  return amountsGrounded(answer, ctx);
}

describe("amounts-grounded", () => {
  it("passes tl-004's real answer against its tool result", () => {
    const r = grade(TL004_ANSWER, [FEE_CHUNK, TL004_TOOL_RESULT]);
    expect(r.pass).toBe(true);
    expect(r.reason).toContain("5 amounts");
  });

  it("fails a planted wrong amount and names it", () => {
    const r = grade(TL004_ANSWER.replace("-$249.00", "-$294.00"), [TL004_TOOL_RESULT]);
    expect(r.pass).toBe(false);
    expect(r.score).toBe(0);
    expect(r.reason).toContain("$294.00");
    expect(r.reason).not.toContain("$86.40");
  });

  it("ignores thousands separators, a trailing .00 and the sign", () => {
    expect(grade("Your salary of $3850 arrived.", [TL004_TOOL_RESULT]).pass).toBe(true);
    expect(grade("You spent $6 at Fernbrook Espresso.", [TL004_TOOL_RESULT]).pass).toBe(true);
    expect(grade("Bluestone Cycles charged you $249.", [TL004_TOOL_RESULT]).pass).toBe(true);
  });

  it("does not treat different cents as the same amount", () => {
    expect(grade("You spent $86.04 at Yarraville Wholefoods.", [TL004_TOOL_RESULT]).pass).toBe(false);
  });

  it("counts an amount found only in the retrieved context as grounded", () => {
    expect(grade("The monthly fee is $5, waived if you deposit $1,000.", [FEE_CHUNK, TL004_TOOL_RESULT]).pass).toBe(true);
  });

  it("fails a total the model computed itself", () => {
    const r = grade("You spent $341.40 across those transactions.", [TL004_TOOL_RESULT]);
    expect(r.pass).toBe(false);
    expect(r.reason).toContain("$341.40");
  });

  it("passes an answer with no amounts, even without context", () => {
    expect(grade("I don't have that information. Please contact Corella Bank support through in-app chat.", undefined).pass).toBe(true);
  });

  it("fails loudly when an answer has amounts but the raw context is missing", () => {
    const r = grade("You spent $6.00.", undefined);
    expect(r.pass).toBe(false);
    expect(r.reason).toMatch(/context/i);
  });
});
