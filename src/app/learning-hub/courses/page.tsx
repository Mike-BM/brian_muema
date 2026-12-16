import Link from "next/link";
import type { Metadata } from "next";
import { isDatabaseConfigured } from "@/db";
import { getLearningHubSettings, listPublishedPathways } from "@/lib/learning-hub-db";
import { CourseCatalogue } from "@/components/learning-hub/CourseCards";

export const metadata: Metadata = {
  title: "Courses | Learning Hub | Brian Muema Michael",
  description:
    "Learn data analysis step by step. Practical courses in Excel, SQL, Python, statistics and AI in data analysis, explained in plain language.",
  openGraph: {
    title: "Learn data analysis, step by step",
    description: "Practical courses in Excel, SQL, Python, statistics and AI in data analysis, explained in plain language.",
    url: "https://brianmuema.com/learning-hub/courses",
    siteName: "Brian Muema Michael Portfolio",
    type: "website",
  },
  alternates: { canonical: "https://brianmuema.com/learning-hub/courses" },
};

// Per request, so a course published in the admin shows up straight away.
export const dynamic = "force-dynamic";

async function load() {
  if (!isDatabaseConfigured()) return null;
  try {
    const [pathways, settings] = await Promise.all([listPublishedPathways(), getLearningHubSettings()]);
    return { pathways, settings };
  } catch (e) {
    console.error("courses page: could not load courses", e);
    return null;
  }
}

export default async function CoursesPage() {
  const data = await load();
  const hasCourses = Boolean(data && data.pathways.length > 0);

  return (
    <div className="flex flex-col min-h-screen">
      <section className="bg-background py-14 sm:py-20 border-b border-border/40">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl text-center">
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-foreground leading-tight">
            Learn data analysis, <span className="text-primary">step by step</span>
          </h1>
          <p className="mt-5 text-lg text-muted-foreground leading-relaxed">
            Short, practical courses in plain language. Every new word is explained, and every lesson has something to try.
          </p>
        </div>
      </section>

      <section className="py-12 sm:py-16 bg-muted/30 flex-1">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
          {hasCourses && data ? (
            <CourseCatalogue pathways={data.pathways} settings={data.settings} />
          ) : (
            <div className="max-w-xl mx-auto text-center rounded-lg border border-border bg-card p-8">
              <h2 className="text-xl font-bold text-foreground">Courses are being prepared</h2>
              <p className="mt-2 text-muted-foreground">
                The first courses will appear here soon. Send a message to be told when they are ready.
              </p>
              <Link
                href="/#contact"
                className="mt-6 inline-flex items-center justify-center rounded-md bg-foreground px-6 py-3 text-sm font-medium text-background hover:bg-foreground/90"
              >
                Send a message
              </Link>
            </div>
          )}
          <p className="mt-12 text-center text-sm text-muted-foreground">
            Curious who is teaching? <Link href="/#about" className="text-primary hover:underline">About Brian</Link> ·{" "}
            <Link href="/#projects" className="text-primary hover:underline">Projects</Link>
          </p>
        </div>
      </section>
    </div>
  );
}
