import { Quote } from "lucide-react";
import type { LearnerShowcase } from "@/lib/learning-hub-types";

/** Cards for students who agreed to be shown: photo, name, skills learned and their own words. */
export function StudentsGrid({ students, title, subtitle }: { students: LearnerShowcase[]; title: string; subtitle: string }) {
  if (students.length === 0) return null;
  return (
    <div>
    <div>
      <h3 className="text-2xl font-bold text-foreground text-center">{title}</h3>
      <p className="mt-2 text-center text-muted-foreground max-w-xl mx-auto">
        {subtitle}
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
    </div>
  );
}
