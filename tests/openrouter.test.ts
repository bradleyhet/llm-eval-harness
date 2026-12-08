import { describe, expect, it } from "vitest";
import { createOpenRouterClient, type ChatRequest } from "../src/assistant/openrouter.js";

/** A fetch stand-in that records each request body and returns one plain completion. */
function recordingFetch(): { fetchImpl: typeof fetch; bodies: Record<string, unknown>[] } {
  const bodies: Record<string, unknown>[] = [];
  const fetchImpl = (async (_url: string | URL | Request, init?: RequestInit) => {
    bodies.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
    const reply = { choices: [{ message: { role: "assistant", content: "ok" }, finish_reason: "stop" }], usage: { cost: 0 } };
    return new Response(JSON.stringify(reply), { status: 200 });
  }) as typeof fetch;
  return { fetchImpl, bodies };
}

const req: ChatRequest = { model: "google/gemini-3.5-flash", messages: [{ role: "user", content: "hi" }] };

describe("OpenRouter client", () => {
  it("sends the reasoning effort as OpenRouter's reasoning.effort", async () => {
    const { fetchImpl, bodies } = recordingFetch();
    await createOpenRouterClient({ apiKey: "test", fetchImpl }).chat({ ...req, reasoningEffort: "minimal" });
    expect(bodies[0]?.reasoning).toEqual({ effort: "minimal" });
  });

  it("sends no reasoning field when no effort is set", async () => {
    const { fetchImpl, bodies } = recordingFetch();
    await createOpenRouterClient({ apiKey: "test", fetchImpl }).chat(req);
    expect(bodies[0]).not.toHaveProperty("reasoning");
  });
});
