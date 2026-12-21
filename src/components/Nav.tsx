"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/check", label: "Check a market" },
  { href: "/report", label: "Report card" },
  { href: "/scan", label: "Scanner" },
];

export function Nav() {
  const path = usePathname();
  return (
    <header className="border-b border-line">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-4">
        <Link href="/" className="wide flex items-center gap-2 text-[20px] font-[800] tracking-[-0.02em]">
          <span aria-hidden className="flex h-5 w-8 overflow-hidden">
            <span className="w-[62%] bg-yes" />
            <span className="w-[38%] bg-no" />
          </span>
          Fairline
        </Link>
        <div className="flex gap-1 text-[15px] font-medium">
          {links.map((l) => {
            const active = path === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`px-3 py-1.5 ${active ? "bg-ink text-paper" : "hover:bg-wash"}`}
              >
                {l.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
