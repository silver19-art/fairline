import { polymarketClosed } from "@/lib/markets";

export async function GET(request: Request) {
  const address = (new URL(request.url).searchParams.get("address") ?? "").trim();
  if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
    return Response.json({ error: "That isn't a wallet address. It starts with 0x and has 42 characters." }, { status: 400 });
  }
  try {
    const bets = await polymarketClosed(address);
    return Response.json({ bets });
  } catch (e) {
    console.error("wallet fetch failed", e);
    return Response.json({ error: "Polymarket didn't respond. Try again in a minute." }, { status: 502 });
  }
}
