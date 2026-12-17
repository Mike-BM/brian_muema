import type { Metadata } from "next";
import { HUB_NAME } from "@/components/learning-hub/hub-brand";

// Defaults for every Learning Hub page, so shared links show the hub, not the portfolio.
export const metadata: Metadata = {
  title: HUB_NAME,
  description: "Learn data analysis, step by step.",
  openGraph: { title: HUB_NAME, description: "Learn data analysis, step by step.", siteName: HUB_NAME, type: "website" },
  twitter: { card: "summary", title: HUB_NAME, description: "Learn data analysis, step by step." },
};

export default function LearningHubLayout({ children }: { children: React.ReactNode }) {
  return children;
}
