import Link from "next/link";
import { ArrowRight, GraduationCap } from "lucide-react";

/** Shown on the Learning Hub page only when at least one course is published. */
export function CoursesCallout() {
  return (
    <section className="bg-primary/5 border-b border-primary/20">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 max-w-5xl">
        <div className="flex items-center gap-3 text-center sm:text-left">
          <GraduationCap className="h-6 w-6 text-primary shrink-0 hidden sm:block" />
          <p className="text-foreground font-medium">Learn data analysis, step by step. See the courses.</p>
        </div>
        <Link
          href="/learning-hub/courses"
          className="inline-flex items-center gap-2 rounded-md bg-foreground px-6 py-2.5 text-sm font-medium text-background hover:bg-foreground/90"
        >
          View courses <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}
