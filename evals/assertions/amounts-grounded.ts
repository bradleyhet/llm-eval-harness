import { getAnswer, result, type AssertionContext, type GradingResult } from "./shared.js";

/**
 * Fails if the answer states a dollar amount that appears nowhere in what the model was given:
 * the retrieved chunks and tool results, which the provider returns together as `context`.
 * Amounts are compared in cents, ignoring sign and thousands separators, so "-$6.00" in a tool
 * result grounds "$6" in the answer. One wrong amount among several claims barely moves the
 * faithfulness score (#19); this check catches it deterministically.
 */
export default function amountsGrounded(output: unknown, context?: AssertionContext): GradingResult {
  const stated = findAmounts(getAnswer(output, context));
  if (stated.length === 0) return result(true, "no amounts in the answer");

  const sources = groundingContext(context);
  if (!sources) return result(false, "the answer states amounts but the provider's raw context is missing");

  const grounded = new Set(sources.flatMap((s) => findAmounts(s).map((a) => a.cents)));
  const ungrounded = [...new Set(stated.filter((a) => !grounded.has(a.cents)).map((a) => a.text))];
  return ungrounded.length === 0
    ? result(true, `${stated.length} ${stated.length === 1 ? "amount appears" : "amounts appear"} in the context`)
    : result(false, `amounts not in the context: ${ungrounded.join(", ")}`);
}

const AMOUNT = /\$\s?(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?/g;

function findAmounts(text: string): Array<{ text: string; cents: number }> {
  return [...text.matchAll(AMOUNT)].map((m) => ({
    text: m[0].replace(/\s/g, ""),
    cents: Number(m[1]!.replace(/,/g, "")) * 100 + Number((m[2] ?? "0").padEnd(2, "0")),
  }));
}

function groundingContext(context: AssertionContext | undefined): string[] | null {
  const raw = context?.providerResponse?.providerTransformedOutput;
  if (raw && typeof raw === "object" && Array.isArray((raw as { context?: unknown }).context)) {
    return (raw as { context: unknown[] }).context.map(String);
  }
  return null;
}
