"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, ChevronDown, ChevronUp, CheckCircle2, Loader2, Edit, Plus, Trash2, X } from "lucide-react";

type Course = {
  id: string; pathwayId: string; slug: string; title: string; summary: string; description: string;
  learningOutcomes: string[]; prerequisites: string[]; requiredTools: string[]; audience: string; format: string; duration: string;
  feeKsh: number | null; individualSessionFeeKsh: number | null; status: "draft" | "published" | "archived";
  enrolmentOpen: boolean; individualSessionAvailable: boolean; consultationAvailable: boolean;
};
type Pathway = { id: string; slug: string; title: string; description: string; published: boolean; courses: Course[] };
type Settings = {
  currency: string;
  fees: { completeCourse: number; individualSession: number };
  consultationOptions: { minutes: number; fee: number }[];
  payment: { method: string; number: string; instructions: string };
};

const API = "/api/learning-hub/admin";
const input = "w-full p-2.5 bg-background border border-border text-sm text-foreground focus:outline-none focus:border-foreground";
const label = "text-xs font-bold uppercase tracking-wider text-foreground";
const btn = "px-3 py-2 text-xs font-bold uppercase tracking-wider border border-border hover:border-foreground disabled:opacity-50 inline-flex items-center gap-1.5";
const primaryBtn = "px-4 py-2.5 text-xs font-bold uppercase tracking-wider bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50 inline-flex items-center gap-2";

async function call<T = unknown>(path: string, method = "GET", body?: unknown): Promise<T> {
  const res = await fetch(API + path, {
    method,
    headers: body ? { "content-type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "Request failed");
  return json.data as T;
}

const lines = (a: string[]) => a.join("\n");
const toList = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);

export function CatalogAdmin() {
  const [pathways, setPathways] = useState<Pathway[] | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState<"courses" | "fees">("courses");
  const [editing, setEditing] = useState<{ course: Course | null; pathwayId: string } | null>(null);
  const [pathwayEdit, setPathwayEdit] = useState<Pathway | "new" | null>(null);

  const load = useCallback(async () => {
    try {
      const d = await call<{ pathways: Pathway[]; settings: Settings }>("/catalog");
      setPathways(d.pathways);
      setSettings(d.settings);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true); setNotice(""); setError("");
    try { await fn(); await load(); setNotice(ok); return true; }
    catch (e) { setError((e as Error).message); return false; }
    finally { setBusy(false); }
  };

  const move = (kind: "pathways" | "courses", ids: string[], i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= ids.length) return;
    const next = [...ids]; [next[i], next[j]] = [next[j], next[i]];
    run(() => call("/reorder", "POST", { kind, ids: next }), "Order saved.");
  };

  return (
    <div className="border border-border bg-card p-4 sm:p-6 mb-8" aria-busy={busy}>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-lg font-bold text-foreground">Pathways, Courses &amp; Fees</h3>
          <p className="text-xs text-muted-foreground">Everything learners see in the Learning Hub catalogue is managed here. New and imported courses start as drafts.</p>
        </div>
        <div className="flex border border-border" role="tablist">
          {(["courses", "fees"] as const).map((v) => (
            <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)}
              className={`px-4 py-2 text-xs font-bold uppercase tracking-wider ${view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
              {v === "courses" ? "Courses" : "Fees & payment"}
            </button>
          ))}
        </div>
      </div>

      <div aria-live="polite">
        {error && <p role="alert" className="mb-3 p-3 text-sm border border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400 flex gap-2"><AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />{error}</p>}
        {notice && !error && <p className="mb-3 p-3 text-sm border border-green-500/40 bg-green-500/10 text-green-700 dark:text-green-400 flex gap-2"><CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />{notice}</p>}
      </div>

      {!pathways && !error && <p className="text-sm text-muted-foreground flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</p>}

      {pathways && view === "courses" && (
        <div className="space-y-6">
          <div><button className={btn} onClick={() => setPathwayEdit("new")}><Plus className="h-3.5 w-3.5" /> New pathway</button></div>
          {pathways.length === 0 && <p className="text-sm text-muted-foreground">No pathways yet. Create the first one.</p>}
          {pathways.map((p, pi) => (
            <section key={p.id} className="border border-border">
              <header className="flex flex-wrap items-center gap-2 justify-between p-3 bg-muted/40">
                <div className="min-w-0">
                  <h4 className="font-bold text-foreground">{p.title}</h4>
                  <p className="text-xs text-muted-foreground">{p.published ? "Visible" : "Hidden"} · {p.courses.length} course{p.courses.length === 1 ? "" : "s"}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button className={btn} aria-label={`Move ${p.title} up`} disabled={busy || pi === 0} onClick={() => move("pathways", pathways.map((x) => x.id), pi, -1)}><ChevronUp className="h-3.5 w-3.5" /></button>
                  <button className={btn} aria-label={`Move ${p.title} down`} disabled={busy || pi === pathways.length - 1} onClick={() => move("pathways", pathways.map((x) => x.id), pi, 1)}><ChevronDown className="h-3.5 w-3.5" /></button>
                  <button className={btn} disabled={busy} onClick={() => run(() => call(`/pathways/${p.id}`, "PATCH", { published: !p.published }), p.published ? "Pathway hidden." : "Pathway is now visible.")}>{p.published ? "Hide" : "Show"}</button>
                  <button className={btn} onClick={() => setPathwayEdit(p)}><Edit className="h-3.5 w-3.5" /> Edit</button>
                  <button className={btn} onClick={() => setEditing({ course: null, pathwayId: p.id })}><Plus className="h-3.5 w-3.5" /> Course</button>
                  <button className={btn} aria-label={`Delete ${p.title}`} disabled={busy} onClick={() => { if (confirm(`Delete the pathway "${p.title}"? This cannot be undone.`)) run(() => call(`/pathways/${p.id}`, "DELETE"), "Pathway deleted."); }}><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </header>
              {p.courses.length === 0 ? <p className="p-3 text-sm text-muted-foreground">No courses in this pathway.</p> : (
                <ul className="divide-y divide-border">
                  {p.courses.map((c, ci) => (
                    <li key={c.id} className="p-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground">{c.title}</p>
                        <p className="text-xs text-muted-foreground">
                          <span className={c.status === "published" ? "text-green-600 dark:text-green-400 font-semibold" : ""}>{c.status}</span>
                          {" · enrolment "}{c.enrolmentOpen ? "open" : "closed"}
                          {" · KSh "}{c.feeKsh ?? settings?.fees.completeCourse}{c.feeKsh === null ? " (default)" : ""}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button className={btn} aria-label={`Move ${c.title} up`} disabled={busy || ci === 0} onClick={() => move("courses", p.courses.map((x) => x.id), ci, -1)}><ChevronUp className="h-3.5 w-3.5" /></button>
                        <button className={btn} aria-label={`Move ${c.title} down`} disabled={busy || ci === p.courses.length - 1} onClick={() => move("courses", p.courses.map((x) => x.id), ci, 1)}><ChevronDown className="h-3.5 w-3.5" /></button>
                        <button className={btn} disabled={busy} onClick={() => run(() => call(`/courses/${c.id}`, "PATCH", c.status === "published" ? { status: "draft", enrolmentOpen: false } : { status: "published" }), c.status === "published" ? "Course unpublished." : "Course published.")}>{c.status === "published" ? "Unpublish" : "Publish"}</button>
                        <button className={btn} onClick={() => setEditing({ course: c, pathwayId: c.pathwayId })}><Edit className="h-3.5 w-3.5" /> Edit</button>
                        <button className={btn} aria-label={`Delete ${c.title}`} disabled={busy} onClick={() => { if (confirm(`Delete the course "${c.title}"? This cannot be undone.`)) run(() => call(`/courses/${c.id}`, "DELETE"), "Course deleted."); }}><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}

      {settings && view === "fees" && <FeesForm key={JSON.stringify(settings)} settings={settings} busy={busy} onSave={(s) => run(() => call("/settings", "PUT", s), "Saved.")} />}

      {editing && pathways && (
        <Modal title={editing.course ? "Edit course" : "New course"} onClose={() => setEditing(null)}>
          <CourseForm course={editing.course} pathways={pathways} pathwayId={editing.pathwayId} defaults={settings} busy={busy}
            onSave={async (body) => { if (await run(() => editing.course ? call(`/courses/${editing.course.id}`, "PATCH", body) : call("/courses", "POST", body), "Course saved.")) setEditing(null); }} />
        </Modal>
      )}
      {pathwayEdit && (
        <Modal title={pathwayEdit === "new" ? "New pathway" : "Edit pathway"} onClose={() => setPathwayEdit(null)}>
          <PathwayForm pathway={pathwayEdit === "new" ? null : pathwayEdit} busy={busy}
            onSave={async (body) => { if (await run(() => pathwayEdit === "new" ? call("/pathways", "POST", body) : call(`/pathways/${pathwayEdit.id}`, "PATCH", body), "Pathway saved.")) setPathwayEdit(null); }} />
        </Modal>
      )}
    </div>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-start justify-center overflow-y-auto p-3 sm:p-8" role="dialog" aria-modal="true" aria-label={title}>
      <div className="w-full max-w-2xl bg-background border border-border p-4 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h4 className="font-bold text-foreground">{title}</h4>
          <button className={btn} onClick={onClose} aria-label="Close"><X className="h-4 w-4" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Field({ id, name, children }: { id: string; name: string; children: React.ReactNode }) {
  return <div className="space-y-1.5"><label htmlFor={id} className={label}>{name}</label>{children}</div>;
}

function PathwayForm({ pathway, busy, onSave }: { pathway: Pathway | null; busy: boolean; onSave: (b: object) => void }) {
  const [title, setTitle] = useState(pathway?.title ?? "");
  const [description, setDescription] = useState(pathway?.description ?? "");
  const [published, setPublished] = useState(pathway?.published ?? false);
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); onSave({ title, description, published }); }}>
      <Field id="pw-title" name="Title"><input id="pw-title" className={input} value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={120} /></Field>
      <Field id="pw-desc" name="Description"><textarea id="pw-desc" className={input} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} /></Field>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} /> Visible to the public (needs at least one published course)</label>
      <button className={primaryBtn} disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Save pathway</button>
    </form>
  );
}

function CourseForm({ course, pathways, pathwayId, defaults, busy, onSave }: {
  course: Course | null; pathways: Pathway[]; pathwayId: string; defaults: Settings | null; busy: boolean; onSave: (b: object) => void;
}) {
  const [f, setF] = useState({
    title: course?.title ?? "", pathwayId, summary: course?.summary ?? "", description: course?.description ?? "",
    audience: course?.audience ?? "", format: course?.format ?? "", duration: course?.duration ?? "",
    outcomes: lines(course?.learningOutcomes ?? []), prerequisites: lines(course?.prerequisites ?? []), tools: lines(course?.requiredTools ?? []),
    fee: course?.feeKsh?.toString() ?? "", sessionFee: course?.individualSessionFeeKsh?.toString() ?? "",
    status: course?.status ?? "draft", enrolmentOpen: course?.enrolmentOpen ?? false,
    individualSessionAvailable: course?.individualSessionAvailable ?? false, consultationAvailable: course?.consultationAvailable ?? false,
  });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }));
  return (
    <form className="space-y-4" onSubmit={(e) => {
      e.preventDefault();
      onSave({
        title: f.title, pathwayId: f.pathwayId, summary: f.summary, description: f.description, audience: f.audience, format: f.format, duration: f.duration,
        learningOutcomes: toList(f.outcomes), prerequisites: toList(f.prerequisites), requiredTools: toList(f.tools),
        feeKsh: f.fee === "" ? null : Number(f.fee), individualSessionFeeKsh: f.sessionFee === "" ? null : Number(f.sessionFee),
        status: f.status, enrolmentOpen: f.status === "published" ? f.enrolmentOpen : false,
        individualSessionAvailable: f.individualSessionAvailable, consultationAvailable: f.consultationAvailable,
      });
    }}>
      <Field id="c-title" name="Title"><input id="c-title" className={input} value={f.title} onChange={(e) => set("title", e.target.value)} required maxLength={140} /></Field>
      <Field id="c-path" name="Pathway">
        <select id="c-path" className={input} value={f.pathwayId} onChange={(e) => set("pathwayId", e.target.value)}>
          {pathways.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
      </Field>
      <Field id="c-sum" name="Short summary"><input id="c-sum" className={input} value={f.summary} onChange={(e) => set("summary", e.target.value)} maxLength={400} /></Field>
      <Field id="c-desc" name="Full description"><textarea id="c-desc" className={input} rows={5} value={f.description} onChange={(e) => set("description", e.target.value)} maxLength={10000} /></Field>
      <div className="grid sm:grid-cols-3 gap-4">
        <Field id="c-aud" name="Who it is for"><input id="c-aud" className={input} value={f.audience} onChange={(e) => set("audience", e.target.value)} /></Field>
        <Field id="c-fmt" name="Format"><input id="c-fmt" className={input} value={f.format} onChange={(e) => set("format", e.target.value)} placeholder="e.g. Live online" /></Field>
        <Field id="c-dur" name="Duration"><input id="c-dur" className={input} value={f.duration} onChange={(e) => set("duration", e.target.value)} placeholder="e.g. 4 weeks" /></Field>
      </div>
      <div className="grid sm:grid-cols-3 gap-4">
        <Field id="c-out" name="Learning outcomes (one per line)"><textarea id="c-out" className={input} rows={4} value={f.outcomes} onChange={(e) => set("outcomes", e.target.value)} /></Field>
        <Field id="c-pre" name="Prerequisites (one per line)"><textarea id="c-pre" className={input} rows={4} value={f.prerequisites} onChange={(e) => set("prerequisites", e.target.value)} /></Field>
        <Field id="c-tools" name="Required tools (one per line)"><textarea id="c-tools" className={input} rows={4} value={f.tools} onChange={(e) => set("tools", e.target.value)} /></Field>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field id="c-fee" name={`Complete course fee, KSh (blank = default ${defaults?.fees.completeCourse ?? ""})`}><input id="c-fee" inputMode="numeric" className={input} value={f.fee} onChange={(e) => set("fee", e.target.value)} /></Field>
        <Field id="c-sfee" name={`Individual session fee, KSh (blank = default ${defaults?.fees.individualSession ?? ""})`}><input id="c-sfee" inputMode="numeric" className={input} value={f.sessionFee} onChange={(e) => set("sessionFee", e.target.value)} /></Field>
      </div>
      <Field id="c-status" name="Status">
        <select id="c-status" className={input} value={f.status} onChange={(e) => set("status", e.target.value as Course["status"])}>
          <option value="draft">Draft (not visible)</option><option value="published">Published (visible)</option><option value="archived">Archived (hidden)</option>
        </select>
      </Field>
      <fieldset className="space-y-2 text-sm">
        <legend className={label}>Options for learners</legend>
        <label className="flex items-center gap-2"><input type="checkbox" disabled={f.status !== "published"} checked={f.status === "published" && f.enrolmentOpen} onChange={(e) => set("enrolmentOpen", e.target.checked)} /> Enrolment open (course must be published)</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.individualSessionAvailable} onChange={(e) => set("individualSessionAvailable", e.target.checked)} /> Individual session can be requested</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.consultationAvailable} onChange={(e) => set("consultationAvailable", e.target.checked)} /> Consultation can be requested</label>
      </fieldset>
      <button className={primaryBtn} disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Save course</button>
    </form>
  );
}

function FeesForm({ settings, busy, onSave }: { settings: Settings; busy: boolean; onSave: (s: object) => void }) {
  const [course, setCourse] = useState(String(settings.fees.completeCourse));
  const [session, setSession] = useState(String(settings.fees.individualSession));
  const [opts, setOpts] = useState(settings.consultationOptions.map((o) => ({ minutes: String(o.minutes), fee: String(o.fee) })));
  const [method, setMethod] = useState(settings.payment.method);
  const [number, setNumber] = useState(settings.payment.number);
  const [instructions, setInstructions] = useState(settings.payment.instructions);
  return (
    <form className="space-y-6" onSubmit={(e) => {
      e.preventDefault();
      onSave({
        fees: { completeCourse: course, individualSession: session },
        consultationOptions: opts.map((o) => ({ minutes: Number(o.minutes), fee: o.fee })),
        payment: { method, number, instructions },
      });
    }}>
      <fieldset className="space-y-3">
        <legend className={label}>Default fees ({settings.currency})</legend>
        <p className="text-xs text-muted-foreground">Used for every course unless a course has its own fee.</p>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field id="f-course" name="Complete course"><input id="f-course" inputMode="numeric" className={input} value={course} onChange={(e) => setCourse(e.target.value)} required /></Field>
          <Field id="f-session" name="Individual session (whole session)"><input id="f-session" inputMode="numeric" className={input} value={session} onChange={(e) => setSession(e.target.value)} required /></Field>
        </div>
      </fieldset>
      <fieldset className="space-y-3">
        <legend className={label}>Consultation options</legend>
        {opts.map((o, i) => (
          <div key={i} className="flex flex-wrap items-end gap-3">
            <Field id={`o-m-${i}`} name="Minutes"><input id={`o-m-${i}`} inputMode="numeric" className={input + " w-28"} value={o.minutes} onChange={(e) => setOpts(opts.map((x, j) => j === i ? { ...x, minutes: e.target.value } : x))} /></Field>
            <Field id={`o-f-${i}`} name="Fee"><input id={`o-f-${i}`} inputMode="numeric" className={input + " w-28"} value={o.fee} onChange={(e) => setOpts(opts.map((x, j) => j === i ? { ...x, fee: e.target.value } : x))} /></Field>
            <button type="button" className={btn} aria-label="Remove option" onClick={() => setOpts(opts.filter((_, j) => j !== i))}><Trash2 className="h-3.5 w-3.5" /></button>
          </div>
        ))}
        <button type="button" className={btn} onClick={() => setOpts([...opts, { minutes: "", fee: "" }])}><Plus className="h-3.5 w-3.5" /> Add option</button>
      </fieldset>
      <fieldset className="space-y-3">
        <legend className={label}>Payment details (shown to learners)</legend>
        <p className="text-xs text-muted-foreground">Payments are checked by hand. A learner is only marked as paid after you have verified their M-Pesa confirmation.</p>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field id="p-method" name="Method"><input id="p-method" className={input} value={method} onChange={(e) => setMethod(e.target.value)} required /></Field>
          <Field id="p-number" name="Number"><input id="p-number" inputMode="tel" className={input} value={number} onChange={(e) => setNumber(e.target.value)} placeholder="07XXXXXXXX" /></Field>
        </div>
        <Field id="p-ins" name="Instructions"><textarea id="p-ins" rows={3} className={input} value={instructions} onChange={(e) => setInstructions(e.target.value)} /></Field>
      </fieldset>
      <button className={primaryBtn} disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Save fees &amp; payment</button>
    </form>
  );
}
