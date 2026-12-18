import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, CheckCircle2, Clock, Layers, Users, Wrench } from "lucide-react";
import { isDatabaseConfigured } from "@/db";
import { effectiveFees, getLearningHubSettings, getPublishedCourse } from "@/lib/learning-hub-db";
import { WaitlistForm } from "@/components/learning-hub/WaitlistForm";
import { formatFee } from "@/components/learning-hub/CourseCards";
import { HUB_NAME } from "@/components/learning-hub/hub-brand";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export const dynamic = "force-dynamic";

async function load(slug: string) {
  if (!isDatabaseConfigured()) return null;
  try {
    // Only published courses in published pathways are returned. Drafts behave as if they do not exist.
    const course = await getPublishedCourse(slug);
    if (!course) return null;
    return { course, settings: await getLearningHubSettings() };
  } catch (e) {
    console.error("course page: could not load course", e);
    return null;
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await load(slug);
  if (!data) return { title: `Course not found | ${HUB_NAME}`, robots: { index: false, follow: false } };
  const { course } = data;
  const description = course.summary || `${course.title}: a practical course at ${HUB_NAME}.`;
  const url = `https://brianmuema.com/learning-hub/courses/${course.slug}`;
  return {
    title: `${course.title} | ${HUB_NAME}`,
    description,
    openGraph: { title: course.title, description, url, siteName: HUB_NAME, type: "website" },
    alternates: { canonical: url },
  };
}

function List({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <section>
      <h2 className="text-xl font-bold text-foreground mb-3">{title}</h2>
      <ul className="space-y-2">
        {items.map((it) => (
          <li key={it} className="flex items-start gap-2.5 text-muted-foreground">
            <CheckCircle2 className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <span>{it}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function CoursePage({ params }: PageProps) {
  const { slug } = await params;
  const data = await load(slug);
  if (!data) notFound();
  const { course, settings } = data;
  const fee = effectiveFees(course, settings).completeCourse;

  return (
    <div className="flex flex-col min-h-screen">
      <section className="bg-background py-10 sm:py-14 border-b border-border/40">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <Link
            href="/learning-hub/courses"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6"
          >
            <ArrowLeft className="h-4 w-4" /> All courses
          </Link>
          <p className="text-sm font-medium text-primary">{course.pathway.title}</p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground leading-tight">
            {course.title}
          </h1>
          {course.summary && <p className="mt-4 text-lg text-muted-foreground max-w-3xl leading-relaxed">{course.summary}</p>}
          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
            {course.duration && (
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4" /> {course.duration}
              </span>
            )}
            {course.format && (
              <span className="inline-flex items-center gap-1.5">
                <Layers className="h-4 w-4" /> {course.format}
              </span>
            )}
            {course.audience && (
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-4 w-4" /> {course.audience}
              </span>
            )}
          </div>
        </div>
      </section>

      <section className="py-10 sm:py-14 bg-muted/30 flex-1">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl grid grid-cols-1 lg:grid-cols-3 gap-10">
          <div className="lg:col-span-2 space-y-10">
            {course.description && (
              <section>
                <h2 className="text-xl font-bold text-foreground mb-3">About this course</h2>
                <p className="text-muted-foreground leading-relaxed whitespace-pre-line">{course.description}</p>
              </section>
            )}
            <List title="What you will learn" items={course.learningOutcomes} />
            <List title="Before you start" items={course.prerequisites} />
            {course.requiredTools.length > 0 && (
              <section>
                <h2 className="text-xl font-bold text-foreground mb-3 inline-flex items-center gap-2">
                  <Wrench className="h-5 w-5 text-primary" /> What you need
                </h2>
                <p className="text-muted-foreground">{course.requiredTools.join(", ")}</p>
              </section>
            )}
          </div>

          <aside className="lg:col-span-1">
            <div className="lg:sticky lg:top-24 rounded-lg border border-border bg-card p-6 shadow-sm">
              <p className="text-sm text-muted-foreground">Course fee</p>
              <p className="text-3xl font-extrabold text-foreground">{formatFee(fee, settings.currency)}</p>
              <div className="mt-5">
                {course.enrolmentOpen ? (
                  <div className="space-y-3">
                    <p className="text-sm text-muted-foreground">
                      Enrolment is open. Online sign-up is being finished, so please send a message to join.
                    </p>
                    <Link
                      href="/learning-hub/contact"
                      className="w-full inline-flex items-center justify-center rounded-md bg-foreground px-6 py-3 text-sm font-medium text-background hover:bg-foreground/90"
                    >
                      Message to enrol
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-sm text-muted-foreground">
                      Enrolment is not open yet. Join the waitlist and you will be told first.
                    </p>
                    <WaitlistForm courseSlug={course.slug} courseTitle={course.title} />
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
