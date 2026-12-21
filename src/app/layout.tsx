import type { Metadata } from "next";
import { Suspense } from "react";
import "@fontsource-variable/archivo/wdth.css";
import "./globals.css";
import { Nav } from "@/components/Nav";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://fairline.vercel.app"),
  title: "Fairline: price the bet before you take it",
  description:
    "Check any Kalshi or Polymarket market against your own odds, size the position, and grade your betting history.",
  openGraph: {
    title: "Fairline",
    description: "Price the bet before you take it. Tools for Kalshi and Polymarket traders.",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <Suspense fallback={<div className="h-[61px] border-b border-line" />}>
          <Nav />
        </Suspense>
        <main className="flex-1">{children}</main>
        <footer className="mt-20 border-t border-line">
          <div className="mx-auto max-w-6xl space-y-2 px-5 py-8 text-[13px] leading-relaxed text-muted">
            <p>
              Fairline is a calculator and a set of notes, not financial advice. It never places trades. Prices come
              from Kalshi&apos;s and Polymarket&apos;s public data and can lag the live order book.
            </p>
            <p>Uploaded files are read in your browser and never sent to our server.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
