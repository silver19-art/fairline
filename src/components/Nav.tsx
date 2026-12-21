"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Logo } from "./Logo";

const links = [
  { href: "/", label: "Markets" },
  { href: "/report", label: "Report card" },
];

export function Nav() {
  const path = usePathname();
  const router = useRouter();
  const [q, setQ] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const v = q.trim();
    if (!v) return;
    if (/kalshi\.com|polymarket\.com/i.test(v)) router.push(`/check?url=${encodeURIComponent(v)}`);
    else router.push(`/?q=${encodeURIComponent(v)}`);
  }

  return (
    <header className="sticky top-0 z-30 border-b border-edge bg-night/90 backdrop-blur">
      <nav className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-2.5">
        <Link href="/" aria-label="Fairline home" className="shrink-0">
          <Logo size={28} />
        </Link>
        <form onSubmit={submit} className="min-w-0 flex-1 sm:max-w-md">
          <label htmlFor="global-search" className="sr-only">
            Search markets or paste a link
          </label>
          <div className="flex items-center gap-2 rounded-full border border-edge bg-card px-4 focus-within:border-yes">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="shrink-0 text-muted" aria-hidden>
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              id="global-search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search markets or paste a Kalshi / Polymarket link"
              className="min-w-0 flex-1 bg-transparent py-2 text-[14px] outline-none placeholder:text-muted/80"
            />
          </div>
        </form>
        <div className="ml-auto hidden items-center gap-1 sm:flex">
          {links.map((l) => {
            const active = l.href === "/" ? path === "/" || path === "/check" : path === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-full px-4 py-1.5 text-[14px] font-black ${active ? "bg-card text-text" : "text-muted hover:text-text"}`}
              >
                {l.label}
              </Link>
            );
          })}
        </div>
      </nav>
      <div className="flex border-t border-edge sm:hidden">
        {links.map((l) => {
          const active = l.href === "/" ? path === "/" || path === "/check" : path === l.href;
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`flex-1 py-2 text-center text-[13px] font-semibold ${active ? "border-b-2 border-yes text-text" : "text-muted"}`}
            >
              {l.label}
            </Link>
          );
        })}
      </div>
    </header>
  );
}
