import Link from "next/link";
import { ArrowRight, Clock, Layers } from "lucide-react";
import type { PathwayWithCourses, LearningHubSettings } from "@/lib/learning-hub-db";
import { effectiveFees } from "@/lib/learning-hub-db";

export function formatFee(amount: number, currency: string) {
  return `${currency} ${amount.toLocaleString("en-KE")}`;
}

export function CourseCatalogue({
  pathways,
  settings,
}: {
  pathways: PathwayWithCourses[];
  settings: LearningHubSettings;
}) {
  return (
    <div className="space-y-14">
      {pathways.map((p) => (
        <section key={p.id} aria-labelledby={`pathway-${p.slug}`}>
          <h2 id={`pathway-${p.slug}`} className="text-2xl font-bold text-foreground">
            {p.title}
          </h2>
          {p.description && <p className="mt-2 text-muted-foreground max-w-3xl">{p.description}</p>}
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {p.courses.map((c) => {
              const fee = effectiveFees(c, settings).completeCourse;
              return (
                <Link
                  key={c.id}
                  href={`/learning-hub/courses/${c.slug}`}
                  className="group flex flex-col rounded-lg border border-border bg-card p-6 shadow-sm transition-colors hover:border-primary/50"
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border ${
                        c.enrolmentOpen
                          ? "bg-primary/10 text-primary border-primary/30"
                          : "bg-accent/15 text-foreground/70 border-border"
                      }`}
                    >
                      {c.enrolmentOpen ? "Enrolment open" : "Waitlist open"}
                    </span>
                    <span className="text-sm font-semibold text-foreground">{formatFee(fee, settings.currency)}</span>
                  </div>
                  <h3 className="text-lg font-bold text-foreground group-hover:text-primary transition-colors">
                    {c.title}
                  </h3>
                  {c.summary && <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{c.summary}</p>}
                  <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    {c.duration && (
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" /> {c.duration}
                      </span>
                    )}
                    {c.format && (
                      <span className="inline-flex items-center gap-1.5">
                        <Layers className="h-3.5 w-3.5" /> {c.format}
                      </span>
                    )}
                  </div>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-primary">
                    See details <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
