import type { AnalysisFacts } from "@/lib/analyze";
import { cleanCopy } from "@/lib/format";
import { recommendationLabel } from "@/lib/labels";
import { fetchRetry } from "@/lib/net";
import { NarrativeSchema } from "@/lib/schemas";
import type { NarrativeSource, Recommendation } from "@/lib/types";

export type ProviderName = Exclude<NarrativeSource, "rules">;

export function activeProvider(): NarrativeSource {
  const choice = process.env.AI_PROVIDER?.toLowerCase();
  const gemini = Boolean(process.env.GEMINI_API_KEY);
  const groq = Boolean(process.env.GROQ_API_KEY);
  const openai = Boolean(process.env.OPENAI_API_KEY);
  if (choice === "rules") return "rules";
  if (choice === "gemini" && gemini) return "gemini";
  if (choice === "groq" && groq) return "groq";
  if (choice === "openai" && openai) return "openai";
  if (gemini) return "gemini";
  if (groq) return "groq";
  if (openai) return "openai";
  return "rules";
}

function promptFor(facts: AnalysisFacts, title: string, project: string): string {
  const { impact, risk, recommendation } = facts;
  return [
    "You write the wording for a project change decision.",
    "Use only the figures below. Do not invent numbers, dates, or people.",
    "Do not use hyphens or dashes in the wording.",
    "Return JSON with keys summary, reasons, and clientNote.",
    "summary is one or two sentences.",
    "reasons is an array of two to four short sentences.",
    "clientNote is a short note a producer could send to the requester.",
    "The decision is already chosen. Explain that decision. Do not pick a different one.",
    `Decision: ${recommendationLabel[recommendation.kind]}.`,
    `Project: ${project}.`,
    `Title: ${title}.`,
    `Scope percent: ${Math.round(impact.scopePercent)}.`,
    `Cost amount: ${Math.round(impact.costDelta)}.`,
    `Cost percent of approved budget: ${Math.round(impact.costPercent)}.`,
    `Schedule delta days: ${impact.scheduleDeltaDays}.`,
    `Baseline duration days: ${impact.baselineDuration}.`,
    `Proposed duration days: ${impact.proposedDuration}.`,
    `Resource percent: ${Math.round(impact.resourcePercent)}.`,
    `Peak load percent: ${Math.round(impact.peakLoad * 100)}.`,
    `Peak person: ${impact.peakPerson}.`,
    `Overall score: ${impact.overallScore} out of 100.`,
    `Risks: delivery ${risk.delivery}, cost ${risk.cost}, resource ${risk.resource}, scope ${risk.scope}.`,
    `Conditions already set: ${recommendation.conditions.join(" ") || "None"}.`,
  ].join("\n");
}

async function complete(provider: ProviderName, prompt: string): Promise<unknown> {
  if (provider === "gemini") {
    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    const response = await fetchRetry(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2, responseMimeType: "application/json" },
        }),
      },
      { timeoutMs: 12000 },
    );
    if (!response.ok) throw new Error("Gemini did not answer.");
    const data = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error("Gemini returned an empty note.");
    return JSON.parse(text);
  }

  const isGroq = provider === "groq";
  const response = await fetchRetry(
    isGroq ? "https://api.groq.com/openai/v1/chat/completions" : "https://api.openai.com/v1/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${isGroq ? process.env.GROQ_API_KEY : process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: isGroq ? process.env.GROQ_MODEL || "llama-3.3-70b-versatile" : process.env.OPENAI_MODEL || "gpt-4o-mini",
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: "You return only valid JSON." },
          { role: "user", content: prompt },
        ],
      }),
    },
    { timeoutMs: 12000 },
  );
  if (!response.ok) throw new Error("The model did not answer.");
  const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error("The model returned an empty note.");
  return JSON.parse(text);
}

export async function narrate(
  facts: AnalysisFacts,
  context: { title: string; project: string },
): Promise<Recommendation> {
  const provider = activeProvider();
  if (provider === "rules") return facts.recommendation;
  try {
    const parsed = NarrativeSchema.safeParse(await complete(provider, promptFor(facts, context.title, context.project)));
    if (!parsed.success) return facts.recommendation;
    return {
      ...facts.recommendation,
      summary: cleanCopy(parsed.data.summary),
      reasons: parsed.data.reasons.map((reason) => cleanCopy(reason)),
      clientNote: cleanCopy(parsed.data.clientNote),
      source: provider,
    };
  } catch {
    return facts.recommendation;
  }
}
