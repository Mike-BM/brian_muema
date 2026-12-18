"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "../ThemeToggle";
import { HUB_NAME } from "./hub-brand";

const links = [
  { name: "Courses", href: "/learning-hub/courses" },
  { name: "Contact", href: "/learning-hub/contact" },
];

/** Student-facing header for every /learning-hub page. It shows no portfolio menu and no personal details. */
export function HubHeader() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/learning-hub" className="font-bold text-xl tracking-tight">
          {HUB_NAME}
        </Link>
        <nav className="flex items-center gap-5 text-sm font-medium">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={pathname.startsWith(l.href) ? "text-primary" : "text-muted-foreground hover:text-foreground"}
            >
              {l.name}
            </Link>
          ))}
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
