import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource-variable/archivo/wdth-italic.css";
import "./globals.css";
import { Nav } from "@/components/Nav";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://fairline.vercel.app"),
  title: "Fairline: find your edge on Kalshi and Polymarket",
  description:
    "Check any Kalshi or Polymarket market against your own odds, size the bet, and grade your betting history.",
  openGraph: {
    title: "Fairline",
    description: "Find your edge on Kalshi and Polymarket.",
    type: "website",
  },
};

export const viewport: Viewport = { themeColor: "#0d0b1a" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <Suspense fallback={<div className="h-[57px] border-b border-edge/70" />}>
          <Nav />
        </Suspense>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-edge/70 pb-24 sm:pb-0">
          <div className="mx-auto max-w-7xl space-y-2 px-4 py-8 text-[13px] leading-relaxed text-muted">
            <p>
              Fairline is a calculator, not financial advice, and it never places trades. Prices come from Kalshi&apos;s
              and Polymarket&apos;s public data and can lag the live order book. 18+ only. Bet what you can afford to lose.
            </p>
            <p>Uploaded files are read in your browser and never sent to our server.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
