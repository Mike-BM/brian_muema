import type { Metadata } from "next";
import { HubContactForm } from "@/components/learning-hub/HubContactForm";
import { HUB_NAME } from "@/components/learning-hub/hub-brand";

export const metadata: Metadata = {
  title: `Contact | ${HUB_NAME}`,
  description: "Ask a question about a course, enrolment or class times.",
  alternates: { canonical: "https://brianmuema.com/learning-hub/contact" },
};

export default function HubContactPage() {
  return (
    <section className="py-14 sm:py-20">
      <div className="container mx-auto px-4 sm:px-6 max-w-xl">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">Contact</h1>
        <p className="mt-3 text-muted-foreground">
          Ask about a course, enrolment or class times. Replies come by email.
        </p>
        <div className="mt-8 rounded-lg border border-border bg-card p-6 shadow-sm">
          <HubContactForm />
        </div>
      </div>
    </section>
  );
}
