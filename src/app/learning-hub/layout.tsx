import type { Metadata } from "next";

// Defaults for every Learning Hub page, so shared links show the hub, not the portfolio.
export const metadata: Metadata = {
  title: "Learning Hub",
  description: "Learn data analysis, step by step.",
  openGraph: { title: "Learning Hub", description: "Learn data analysis, step by step.", siteName: "Learning Hub", type: "website" },
  twitter: { card: "summary", title: "Learning Hub", description: "Learn data analysis, step by step." },
};

export default function LearningHubLayout({ children }: { children: React.ReactNode }) {
  return children;
}
