import Link from "next/link";
import { ArrowRight, BookOpen, GraduationCap, Layers, Presentation, Quote } from "lucide-react";
import { getLearningHubData, isLearningHubLive } from "@/lib/learning-hub-data";
import { HUB_NAME } from "@/components/learning-hub/hub-brand";

/** Portfolio section that shows the teaching work behind the hub, built from the hub's own content. */
export async function TeachingSection() {
  const [hub, live] = await Promise.all([getLearningHubData(), isLearningHubLive()]);
  if (hub.paths.length === 0) return null;

  // Only people who agreed to be shown AND have a photo are listed. Photos and consent are managed in the admin.
  const students = hub.learnerShowcase.filter((l) => l.publishedWithConsent === true && l.image && !l.image.includes("placeholder"));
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
            <h3 className="text-2xl font-bold text-foreground text-center">Students I have trained</h3>
            <p className="mt-2 text-center text-muted-foreground max-w-xl mx-auto">
              People I have taught, shown with their permission.
            </p>
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {students.map((l) => (
                <figure key={l.id} className="rounded-lg border border-border bg-card p-6 flex flex-col">
                  <div className="flex items-center gap-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={l.image}
                      alt={`Photo of ${l.learnerName}`}
                      loading="lazy"
                      className="h-16 w-16 rounded-full object-cover border border-border"
                    />
                    <figcaption>
                      <p className="font-bold text-foreground">{l.learnerName}</p>
                      {l.role && <p className="text-xs text-muted-foreground">{l.role}</p>}
                      {l.cohort && <p className="text-xs text-primary">{l.cohort}</p>}
                    </figcaption>
                  </div>
                  {l.technologies.length > 0 && (
                    <div className="mt-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Learned</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {l.technologies.map((t) => (
                          <span key={t} className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {l.projectTitle && <p className="mt-3 text-sm font-medium text-foreground">{l.projectTitle}</p>}
                  {l.quote && (
                    <blockquote className="mt-3 text-sm text-muted-foreground leading-relaxed">
                      <Quote className="h-4 w-4 text-primary mb-1" />
                      {l.quote}
                    </blockquote>
                  )}
                </figure>
              ))}
            </div>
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
