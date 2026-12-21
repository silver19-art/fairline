"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/check", label: "Check", long: "Check a market", icon: "M4 12h16M12 4v16" },
  { href: "/report", label: "Report", long: "Report card", icon: "M5 19V9m7 10V5m7 14v-7" },
  { href: "/scan", label: "Scanner", long: "Scanner", icon: "M4 6h16M4 12h10M4 18h6" },
];

export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <span aria-hidden className="grid h-8 w-8 -skew-x-12 place-items-center rounded-md bg-yes text-night">
        <span className="punch text-[20px] skew-x-12">F</span>
      </span>
      <span className="punch-i text-[26px] tracking-tight">FAIRLINE</span>
    </span>
  );
}

export function Nav() {
  const path = usePathname();
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-edge/70 bg-night/85 backdrop-blur">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link href="/" aria-label="Fairline home">
            <Logo />
          </Link>
          <div className="hidden gap-1 rounded-full bg-card p-1 sm:flex">
            {links.map((l) => {
              const active = path === l.href;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-full px-4 py-1.5 text-[14px] font-bold transition-colors ${
                    active ? "bg-text text-night" : "text-muted hover:text-text"
                  }`}
                >
                  {l.long}
                </Link>
              );
            })}
          </div>
        </nav>
      </header>

      {/* App-style tab bar on phones */}
      <nav
        aria-label="Tools"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-edge bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden"
      >
        <div className="grid grid-cols-3">
          {links.map((l) => {
            const active = path === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-1 py-2.5 text-[12px] font-bold ${active ? "text-yes" : "text-muted"}`}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
                  <path d={l.icon} />
                </svg>
                {l.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
