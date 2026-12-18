"use client";

import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";

const field =
  "w-full rounded-md border border-border bg-background px-3 py-2.5 text-base text-foreground focus:outline-none focus:ring-2 focus:ring-primary";

export function HubContactForm() {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    data.set("subject", `Learning Hub: ${String(data.get("topic") || "Question")}`);
    data.delete("topic");
    setState("sending");
    try {
      const res = await fetch("/api/contact", { method: "POST", body: data });
      if (res.ok) {
        setState("sent");
        form.reset();
      } else setState("error");
    } catch {
      setState("error");
    }
  }

  if (state === "sent") {
    return (
      <div role="status" className="flex items-start gap-3 rounded-lg border border-primary/30 bg-primary/10 p-5">
        <CheckCircle2 className="h-5 w-5 text-primary shrink-0 mt-0.5" />
        <p className="text-sm text-foreground">Thank you. Your message was sent, and you will get a reply by email.</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label htmlFor="hc-name" className="block text-sm font-medium mb-1">Your name</label>
        <input id="hc-name" name="name" required maxLength={120} autoComplete="name" className={field} />
      </div>
      <div>
        <label htmlFor="hc-email" className="block text-sm font-medium mb-1">Your email</label>
        <input id="hc-email" name="email" type="email" required maxLength={200} autoComplete="email" inputMode="email" className={field} />
      </div>
      <div>
        <label htmlFor="hc-topic" className="block text-sm font-medium mb-1">What is it about?</label>
        <select id="hc-topic" name="topic" className={field} defaultValue="Question about a course">
          <option>Question about a course</option>
          <option>Enrolment</option>
          <option>Class times</option>
          <option>Something else</option>
        </select>
      </div>
      <div>
        <label htmlFor="hc-message" className="block text-sm font-medium mb-1">Your message</label>
        <textarea id="hc-message" name="message" required maxLength={5000} rows={5} className={field} />
      </div>
      <button
        type="submit"
        disabled={state === "sending"}
        className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-foreground px-6 py-3 text-sm font-medium text-background hover:bg-foreground/90 disabled:opacity-60"
      >
        {state === "sending" && <Loader2 className="h-4 w-4 animate-spin" />}
        {state === "sending" ? "Sending..." : "Send message"}
      </button>
      {state === "error" && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          Something went wrong. Please try again.
        </p>
      )}
    </form>
  );
}
