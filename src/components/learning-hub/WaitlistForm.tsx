"use client";

import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";

type State = "idle" | "sending" | "joined" | "already" | "error";

export function WaitlistForm({ courseSlug, courseTitle }: { courseSlug: string; courseTitle: string }) {
  const [state, setState] = useState<State>("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setState("sending");
    setMessage("");
    try {
      const res = await fetch("/api/learning-hub/waitlist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          courseSlug,
          name: data.get("name"),
          email: data.get("email"),
          website: data.get("website"),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.ok) {
        setState(json.status === "already" ? "already" : "joined");
        form.reset();
      } else {
        setState("error");
        setMessage(json.error || "Something went wrong. Please try again.");
      }
    } catch {
      setState("error");
      setMessage("Could not connect. Please check your internet and try again.");
    }
  }

  if (state === "joined" || state === "already") {
    return (
      <div role="status" className="flex items-start gap-3 rounded-lg border border-primary/30 bg-primary/10 p-4">
        <CheckCircle2 className="h-5 w-5 text-primary shrink-0 mt-0.5" />
        <div className="text-sm text-foreground">
          <p className="font-semibold">
            {state === "joined" ? "You are on the list." : "You are already on the list."}
          </p>
          <p className="text-muted-foreground mt-1">
            You will be told when enrolment opens for {courseTitle}. Nothing else will be sent.
          </p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3" noValidate>
      <div>
        <label htmlFor="wl-name" className="block text-sm font-medium text-foreground mb-1">
          Your name
        </label>
        <input
          id="wl-name"
          name="name"
          type="text"
          required
          maxLength={120}
          autoComplete="name"
          className="w-full rounded-md border border-border bg-background px-3 py-2.5 text-base text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>
      <div>
        <label htmlFor="wl-email" className="block text-sm font-medium text-foreground mb-1">
          Your email
        </label>
        <input
          id="wl-email"
          name="email"
          type="email"
          required
          maxLength={200}
          autoComplete="email"
          inputMode="email"
          className="w-full rounded-md border border-border bg-background px-3 py-2.5 text-base text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>
      {/* Hidden from people; bots tend to fill it in. */}
      <div aria-hidden="true" className="hidden">
        <label htmlFor="wl-website">Website</label>
        <input id="wl-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <button
        type="submit"
        disabled={state === "sending"}
        className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-foreground px-6 py-3 text-sm font-medium text-background transition-colors hover:bg-foreground/90 disabled:opacity-60"
      >
        {state === "sending" && <Loader2 className="h-4 w-4 animate-spin" />}
        {state === "sending" ? "Joining..." : "Join the waitlist"}
      </button>
      {state === "error" && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {message}
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        Your email is only used to tell you when enrolment opens for this course.
      </p>
    </form>
  );
}
