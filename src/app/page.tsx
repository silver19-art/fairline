import Link from "next/link";
import { HomeLive } from "@/components/HomeLive";
import { HeroDemo } from "@/components/HeroDemo";

const tools = [
  { href: "/check", name: "Check a market", body: "Paste any Kalshi or Polymarket link. See the chart, set your line, get your edge and a bet size." },
  { href: "/report", name: "Grade your bets", body: "Upload your Kalshi history or paste a Polymarket wallet. Get a letter grade and find your leaks." },
  { href: "/scan", name: "Scanner", body: "Biggest movers, most traded and widest spreads across both exchanges, refreshed every few minutes." },
];

export default function Home() {
  return (
    <div>
      <HomeLive>
        <div>
          <h1 className="punch-i text-[4rem] uppercase sm:text-[5.6rem] lg:text-[6.4rem]">
            Bet the line,
            <br />
            <span className="text-yes">not the vibe.</span>
          </h1>
          <p className="mt-6 max-w-[30rem] text-[18px] leading-relaxed text-muted">
            Every price on Kalshi and Polymarket is a probability. Put your own number next to it and Fairline shows the
            edge, the bet size and how your past bets really did.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/check"
              className="rounded-full bg-text px-7 py-3.5 text-[16px] font-black text-night transition-transform hover:scale-[1.02] active:scale-[0.98]"
            >
              Check a market
            </Link>
            <Link href="/report" className="rounded-full bg-raise px-7 py-3.5 text-[16px] font-black hover:bg-edge">
              Grade my bets
            </Link>
          </div>
        </div>
      </HomeLive>

      <section className="border-y border-edge/70 bg-card/40">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 lg:grid-cols-[1fr_1.05fr] lg:items-center">
          <div>
            <h2 className="punch-i text-[2.6rem] uppercase">Drag your line. See your edge.</h2>
            <p className="mt-3 max-w-[32rem] text-[16px] leading-relaxed text-muted">
              If YES costs 62¢ and you think it hits 70% of the time, that&apos;s an 8-point edge worth about 13% per
              dollar. Fairline sizes the bet with the Kelly formula, and most sharps use half or a quarter of it,
              because your 70% is a guess too.
            </p>
          </div>
          <HeroDemo />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid gap-3 md:grid-cols-3">
          {tools.map((t) => (
            <Link key={t.href} href={t.href} className="group rounded-3xl bg-card p-6 transition-colors hover:bg-raise">
              <h2 className="punch text-[30px] uppercase">{t.name}</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">{t.body}</p>
              <span className="mt-4 inline-block text-[14px] font-black text-yes group-hover:underline">Open</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
