import type { Metadata } from "next";
import { ReportClient } from "./ReportClient";

export const metadata: Metadata = { title: "Report card | Fairline" };

export default function ReportPage() {
  return <ReportClient />;
}
