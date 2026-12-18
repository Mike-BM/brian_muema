import Link from "next/link";
import { HUB_NAME } from "./hub-brand";

/** Student-facing footer for every /learning-hub page. Names the hub only; no personal details. */
export function HubFooter() {
  return (
    <footer className="border-t border-border/40 py-10 bg-muted/50 mt-24">
      <div className="container mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
        <p>
          © {new Date().getFullYear()} {HUB_NAME}
        </p>
        <nav className="flex flex-wrap justify-center gap-5">
          <Link href="/learning-hub/courses" className="hover:text-foreground">Courses</Link>
          <Link href="/learning-hub/contact" className="hover:text-foreground">Contact</Link>
          <Link href="/privacy" className="hover:text-foreground">Privacy</Link>
          <Link href="/terms" className="hover:text-foreground">Terms</Link>
        </nav>
      </div>
    </footer>
  );
}
