import Link from "next/link";
import { HeroDemo } from "@/components/HeroDemo";

const tools = [
  {
    href: "/check",
    name: "Check a market",
    body: "Paste a Kalshi or Polymarket link. See every outcome's bid and ask as a probability, set your own number, and get the edge and a Kelly stake.",
  },
  {
    href: "/report",
    name: "Report card",
    body: "Upload your Kalshi trade history or paste a Polymarket wallet. See your real return, how often your 20¢ bets actually hit, and where fees and categories cost you.",
  },
  {
    href: "/scan",
    name: "Scanner",
    body: "The day's busiest markets on both exchanges, sortable by biggest price move, widest spread and closing soonest.",
  },
];

export default function Home() {
  return (
    <div>
      <section className="mx-auto grid max-w-6xl gap-12 px-5 pb-16 pt-12 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-14 lg:pt-16">
        <div>
          <h1 className="wide text-[2.9rem] font-[850] leading-[0.98] tracking-[-0.035em] sm:text-[4rem] lg:text-[4.4rem]">
            Price the bet before you take it.
          </h1>
          <p className="mt-6 max-w-[33rem] text-[19px] leading-relaxed text-muted">
            A 62¢ contract is the market saying 62%. Fairline puts your number next to it, shows the gap, and tells you
            how much that gap is worth, for any market on Kalshi or Polymarket.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/check" className="bg-ink px-5 py-3 text-[16px] font-semibold text-paper hover:bg-ink/85">
              Check a market
            </Link>
            <Link href="/report" className="border-2 border-ink px-5 py-[10px] text-[16px] font-semibold hover:bg-wash">
              Grade my bets
            </Link>
          </div>
        </div>
        <HeroDemo />
      </section>

      <section className="border-t-2 border-ink">
        <div className="mx-auto grid max-w-6xl md:grid-cols-3">
          {tools.map((t, i) => (
            <Link
              key={t.href}
              href={t.href}
              className={`group block px-5 py-9 hover:bg-wash md:px-7 ${i > 0 ? "border-t border-line md:border-l md:border-t-0" : ""}`}
            >
              <h2 className="wide text-[22px] font-[800] tracking-[-0.02em] group-hover:underline group-hover:underline-offset-4">
                {t.name}
              </h2>
              <p className="mt-2 text-[16px] leading-relaxed text-muted">{t.body}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-wash">
        <div className="mx-auto max-w-6xl px-5 py-14">
          <h2 className="wide max-w-2xl text-[1.9rem] font-[800] leading-tight tracking-[-0.025em]">
            The math is simple. Doing it every time is the hard part.
          </h2>
          <div className="mt-8 grid gap-8 text-[16px] leading-relaxed md:grid-cols-3">
            <p>
              <span className="font-semibold">Edge</span> is your probability minus the price. Thinking a 62¢ YES is
              really 70% is an 8-point edge.
            </p>
            <p>
              <span className="font-semibold">Expected return</span> is what that edge earns per dollar over many bets:
              70 ÷ 62 − 1, about 13%.
            </p>
            <p>
              <span className="font-semibold">Kelly</span> sizes the bet to the edge. Most people bet half or a quarter
              of it, because your 70% is an estimate too.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
