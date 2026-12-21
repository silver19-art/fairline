import type { Metadata } from "next";
import { CheckClient } from "./CheckClient";

export const metadata: Metadata = { title: "Check a market | Fairline" };

export default function CheckPage() {
  return <CheckClient />;
}
