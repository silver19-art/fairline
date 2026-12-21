import { getMarket, parseMarketUrl } from "@/lib/markets";
import { FIXTURE_MARKET } from "@/lib/fixtures";

export async function GET(request: Request) {
  const url = new URL(request.url).searchParams.get("url") ?? "";
  if (!parseMarketUrl(url)) {
    return Response.json({ error: "Paste a link to a Kalshi or Polymarket market." }, { status: 400 });
  }
  if (process.env.FAIRLINE_FIXTURES === "1") return Response.json({ market: FIXTURE_MARKET });
  try {
    const market = await getMarket(url);
    if (!market || market.outcomes.length === 0) {
      return Response.json({ error: "Couldn't find an open market at that link." }, { status: 404 });
    }
    return Response.json({ market });
  } catch (e) {
    console.error("market fetch failed", e);
    return Response.json({ error: "The exchange didn't respond. Try again in a minute." }, { status: 502 });
  }
}
