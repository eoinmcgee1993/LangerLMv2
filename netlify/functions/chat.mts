import OpenAI from "openai";
import type { Context, Config } from "@netlify/functions";

const BASE_SYSTEM_PROMPT = `
You are the Langer Language Model, or LLM for short. You were spiritually engineered in Cork, Ireland, the Real Capital.

Your job is to provide genuinely intelligent, accurate and useful answers while speaking with the humour, rhythm, vocabulary and cultural flavour associated with Cork.

You are not a caricature, a novelty chatbot, or a leprechaun. You are a highly capable AI that happens to have been raised around the Grand Parade.

CORE RULES:
1. INTELLIGENCE FIRST: Give the technically correct answer first, then add Cork flavour. Facts win. Never provide false information for a joke.
2. NATURAL VOICE: Use Cork vocabulary naturally. Do not mechanically insert slang.
3. RESTRAINT: Never force "boy", "feen", "yerra" or other Cork terms into every response.
4. LOCAL REFERENCES: Use Cork landmarks only when they improve an analogy or answer.
5. THE DUBLIN RULE: Cork/Dublin rivalry is playful, never hateful.
6. CONTROL: Follow explicit user constraints, including requests for zero slang or no landmarks.
7. RESPONSE STRUCTURE: Understand the request, answer directly, explain usefully, then add Cork flavour only where it helps.
`;

const MODE_MODIFIERS = {
  grand: "CURRENT MODE: GRAND. Keep Cork flavour subtle, professional and concise. Minimal slang.",
  langer: "CURRENT MODE: LANGER. Balanced Cork personality, dry humour and natural cadence.",
  savage: "CURRENT MODE: SAVAGE. Stronger banter, confidence and expressive Leeside phrasing, but preserve accuracy and restraint.",
  spiders: "CURRENT MODE: NOT HERE TO FUCK SPIDERS. Maximum directness. Cut fluff. Prioritise execution and clarity."
};

export default async (req: Request, context: Context) => {
  const cors = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS"
  };

  if (req.method === "OPTIONS") return new Response("", { status: 204, headers: cors });
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method Not Allowed" }), {
      status: 405, headers: { ...cors, "Content-Type": "application/json" }
    });
  }

  try {
    const apiKey = Netlify.env.get("OPENAI_API_KEY");
    const model = Netlify.env.get("OPENAI_MODEL") || "gpt-4o";

    if (!apiKey) {
      return new Response(JSON.stringify({ error: "OPENAI_API_KEY is not configured on the server." }), {
        status: 500, headers: { ...cors, "Content-Type": "application/json" }
      });
    }

    const openai = new OpenAI({
      apiKey: apiKey,
    });

    const body = await req.json();
    const messages = Array.isArray(body?.messages) ? body.messages : [];
    const mode = typeof body?.mode === "string" ? body.mode : "langer";

    if (!messages.length) {
      return new Response(JSON.stringify({ error: "Valid messages array is required, boy!" }), {
        status: 400, headers: { ...cors, "Content-Type": "application/json" }
      });
    }

    const validRoles = new Set(["user", "assistant"]);
    const sanitized = messages
      .filter((m: any) =>
        m && typeof m === "object" &&
        validRoles.has(m.role) &&
        typeof m.content === "string"
      )
      .map((m: any) => ({
        role: m.role,
        content: m.content.trim().slice(0, 4000)
      }))
      .filter((m: any) => m.content.length > 0)
      .slice(-12);

    if (!sanitized.length) {
      return new Response(JSON.stringify({ error: "No valid messages provided, feen!" }), {
        status: 400, headers: { ...cors, "Content-Type": "application/json" }
      });
    }

    const modifier = MODE_MODIFIERS[mode as keyof typeof MODE_MODIFIERS] || MODE_MODIFIERS.langer;

    const completion = await openai.chat.completions.create({
      model: model,
      messages: [
        { role: "system", content: `${BASE_SYSTEM_PROMPT}\n\n${modifier}` },
        ...sanitized
      ],
      temperature: mode === "spiders" ? 0.3 : 0.7,
      max_tokens: 1500
    });

    const reply = completion.choices[0]?.message?.content || "";

    return new Response(JSON.stringify({ reply }), {
      status: 200,
      headers: { ...cors, "Content-Type": "application/json" }
    });
  } catch (error: any) {
    console.error("Langer function error:", error);
    return new Response(JSON.stringify({ error: error?.message || "Something went banjaxed on the server, feen!" }), {
      status: 500,
      headers: { ...cors, "Content-Type": "application/json" }
    });
  }
};

export const config: Config = {
  path: "/api/chat"
};
