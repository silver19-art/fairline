import { getHistory, type Range } from "@/lib/history";

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const key = q.get("key") ?? "";
  const range = (["1d", "1w", "1m"].includes(q.get("range") ?? "") ? q.get("range") : "1w") as Range;
  if (!/^(kalshi|polymarket|fixture):/.test(key)) return Response.json({ points: [] }, { status: 400 });
  if (key.startsWith("fixture:") || process.env.FAIRLINE_FIXTURES === "1") {
    const now = Math.floor(Date.now() / 1000);
    let p = 0.55;
    const points = Array.from({ length: 80 }, (_, i) => {
      p = Math.min(0.95, Math.max(0.05, p + Math.sin(i / 6) * 0.012 + (((i * 37) % 11) - 5) / 600));
      return { t: now - (80 - i) * 3600, p };
    });
    return Response.json({ points });
  }
  try {
    return Response.json({ points: await getHistory(key, range) });
  } catch (e) {
    console.error("history failed", e);
    return Response.json({ points: [] });
  }
}
