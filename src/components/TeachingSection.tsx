import Link from "next/link";
import { ArrowRight, BookOpen, GraduationCap, Layers, Presentation } from "lucide-react";
import { getLearningHubData, isLearningHubLive } from "@/lib/learning-hub-data";
import { StudentsGrid } from "@/components/StudentsGrid";
import { visibleStudents } from "@/lib/students";
import { HUB_NAME } from "@/components/learning-hub/hub-brand";

/** Portfolio section that shows the teaching work behind the hub, built from the hub's own content. */
export async function TeachingSection() {
  const [hub, live] = await Promise.all([getLearningHubData(), isLearningHubLive()]);
  if (hub.paths.length === 0) return null;

  // Only people who agreed to be shown AND have a photo are listed. Photos and consent are managed in the admin.
  const students = visibleStudents(hub.learnerShowcase);
  const lessons = hub.paths.reduce((n, p) => n + p.lessons.length, 0);
  const freeResources = hub.resources.filter((r) => r.access === "Free").length;
  const stats = [
    { icon: Layers, value: hub.paths.length, label: "Learning paths" },
    { icon: BookOpen, value: lessons, label: "Lessons" },
    { icon: GraduationCap, value: freeResources, label: "Free resources" },
    { icon: Presentation, value: hub.workshops.length, label: "Workshops" },
  ];

  return (
    <section id="teaching" className="py-16 bg-muted/30">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-3xl font-bold text-foreground">Teaching &amp; Training</h2>
          <p className="mt-3 text-muted-foreground">
            Alongside my own projects, I teach practical data analysis through {HUB_NAME}, in plain language, with hands-on work in every lesson.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map(({ icon: Icon, value, label }) => (
            <div key={label} className="rounded-lg border border-border bg-card p-5 text-center">
              <Icon className="h-5 w-5 text-primary mx-auto" />
              <p className="mt-2 text-2xl font-extrabold text-foreground">{value}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          {hub.paths.map((p) => (
            <div key={p.id} className="rounded-lg border border-border bg-card p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                {p.level} · {p.duration}
              </p>
              <h3 className="mt-2 text-lg font-bold text-foreground">{p.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{p.headline}</p>
              <p className="mt-3 text-xs text-muted-foreground">
                {p.lessons.length} lessons · {p.featuredTechnologies.slice(0, 4).join(", ")}
              </p>
            </div>
          ))}
        </div>


        {students.length > 0 && (
          <div className="mt-14">
            <StudentsGrid students={students} title="Students I have trained" subtitle="People I have taught, shown with their permission." />
          </div>
        )}

        <div className="mt-10 text-center">
          <Link
            href="/learning-hub"
            className="inline-flex items-center gap-2 rounded-md bg-foreground px-6 py-3 text-sm font-medium text-background hover:bg-foreground/90"
          >
            {live ? `Visit ${HUB_NAME}` : `${HUB_NAME}: opening soon`} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
