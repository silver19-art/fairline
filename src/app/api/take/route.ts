import { GUARDRAILS, aiEnabled, generateText, rateLimited } from "@/lib/ai";

const clip = (s: unknown, n: number) => String(s ?? "").slice(0, n);

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return Response.json({ error: "Invalid request" }, { status: 400 });
  if (!aiEnabled()) return Response.json({ off: true });
  const ip = (request.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim();
  if (rateLimited(ip)) return Response.json({ error: "Hourly limit reached. Try again later." }, { status: 429 });

  let prompt: string;
  if (body.kind === "market") {
    prompt = `${GUARDRAILS}

In about 150 words, explain this market: what has to happen for YES to resolve, what the current prices say in probability terms, which outcome the market favors and how strongly, and 2-3 specific things worth checking before forming your own number. If the user gave a fair probability, say plainly how far it is from the market and what would have to be true for them to be right.

MARKET:
<<<
${clip(body.data, 6000)}
>>>`;
  } else if (body.kind === "report") {
    prompt = `${GUARDRAILS}

In about 150 words, read this trader's report card like a coach: the 2-3 patterns that matter most (calibration by price, categories, fees, YES vs NO), what each pattern means, and a habit that would fix it. Use the numbers given; don't invent any.

REPORT:
<<<
${clip(body.data, 6000)}
>>>`;
  } else {
    return Response.json({ error: "Unknown request" }, { status: 400 });
  }
  try {
    return Response.json({ text: await generateText(prompt) });
  } catch (e) {
    console.error("take failed", e);
    return Response.json({ error: "The AI note didn't finish. Try again." }, { status: 502 });
  }
}
