import Link from "next/link";
import { HeroDemo } from "@/components/HeroDemo";

const tools = [
  {
    href: "/check",
    tag: "CHECK",
    name: "Check any market",
    body: "Paste a Kalshi or Polymarket link. Set your line, see your edge, get a bet size.",
    tone: "text-yes",
  },
  {
    href: "/report",
    tag: "GRADE",
    name: "Grade your bets",
    body: "Upload your Kalshi history or paste a Polymarket wallet. Get a letter grade and see where you leak money.",
    tone: "text-gold",
  },
  {
    href: "/scan",
    tag: "SCAN",
    name: "See what's moving",
    body: "The day's biggest movers, most traded markets and widest spreads across both exchanges.",
    tone: "text-no",
  },
];

export default function Home() {
  return (
    <div>
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-brand/25 blur-[120px]"
        />
        <div className="relative mx-auto grid max-w-6xl gap-10 px-4 pb-14 pt-10 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-12 lg:pt-16">
          <div>
            <h1 className="punch-i text-[4.2rem] uppercase sm:text-[6rem] lg:text-[7.2rem]">
              Bet the
              <br />
              line, not
              <br />
              <span className="text-yes">the vibe.</span>
            </h1>
            <p className="mt-6 max-w-[30rem] text-[18px] leading-relaxed text-muted">
              Every Kalshi and Polymarket price is a probability. Put your own number next to it and Fairline tells you if
              there&apos;s an edge and how much to bet.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/check"
                className="rounded-full bg-yes px-7 py-3.5 text-[16px] font-black text-night transition-transform hover:scale-[1.03] active:scale-[0.98]"
              >
                Check a market
              </Link>
              <Link
                href="/report"
                className="rounded-full bg-raise px-7 py-3.5 text-[16px] font-black transition-colors hover:bg-edge"
              >
                Grade my bets
              </Link>
            </div>
          </div>
          <HeroDemo />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16">
        <div className="grid gap-3 md:grid-cols-3">
          {tools.map((t) => (
            <Link key={t.href} href={t.href} className="group rounded-3xl bg-card p-6 transition-colors hover:bg-raise">
              <span className={`punch-i text-[15px] ${t.tone}`}>{t.tag}</span>
              <h2 className="punch mt-2 text-[34px] uppercase">{t.name}</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">{t.body}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20">
        <div className="rounded-3xl border border-edge p-6 sm:p-8">
          <h2 className="punch-i text-[2.6rem] uppercase">How edge works</h2>
          <div className="mt-6 grid gap-6 text-[15px] leading-relaxed text-muted md:grid-cols-3">
            <p>
              <span className="font-black text-text">Edge</span> is your line minus the price. If YES costs 62¢ and you
              think it hits 70% of the time, that&apos;s +8.
            </p>
            <p>
              <span className="font-black text-text">Expected return</span> is what that edge earns per dollar over many
              bets: 70 ÷ 62 − 1, about +13%.
            </p>
            <p>
              <span className="font-black text-text">Kelly</span> sizes the bet to the edge. Most sharps bet half or a
              quarter of it, because your 70% is a guess too.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
