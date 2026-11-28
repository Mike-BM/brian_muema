import { eq, inArray, sql } from 'drizzle-orm';
import * as schema from '../db/schema';
import type { Db } from './learning-hub-queries';

/**
 * Learning Hub admin operations. Pure functions over a database handle, so they run against Neon in
 * production and PGlite in tests. Authorisation is NOT done here: route handlers must check the admin
 * session first. Every function validates its input and throws `ValidationError` for bad input.
 */

export class ValidationError extends Error {
  constructor(message: string, public field?: string) {
    super(message);
    this.name = 'ValidationError';
  }
}
export class NotFoundError extends Error {
  constructor(message = 'Not found') {
    super(message);
    this.name = 'NotFoundError';
  }
}
export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConflictError';
  }
}

type Input = Record<string, unknown>;
const isObj = (v: unknown): v is Input => !!v && typeof v === 'object' && !Array.isArray(v);

// Strip control characters (keep newline/tab) and trim. Output is plain text; React escapes it on render.
const clean = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();

function text(v: unknown, field: string, o: { max: number; required?: boolean }): string | undefined {
  if (v === undefined) {
    if (o.required) throw new ValidationError(`${field} is required`, field);
    return undefined;
  }
  if (typeof v !== 'string') throw new ValidationError(`${field} must be text`, field);
  const s = clean(v);
  if (o.required && !s) throw new ValidationError(`${field} is required`, field);
  if (s.length > o.max) throw new ValidationError(`${field} is too long (max ${o.max} characters)`, field);
  return s;
}

function bool(v: unknown, field: string): boolean | undefined {
  if (v === undefined) return undefined;
  if (typeof v !== 'boolean') throw new ValidationError(`${field} must be true or false`, field);
  return v;
}

/** Whole KSh amount, 0 to 1,000,000. `null` means "use the default". */
function fee(v: unknown, field: string, allowNull: boolean): number | null | undefined {
  if (v === undefined) return undefined;
  if (v === null || v === '') {
    if (allowNull) return null;
    throw new ValidationError(`${field} is required`, field);
  }
  const n = typeof v === 'string' ? Number(v) : v;
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 0 || n > 1_000_000)
    throw new ValidationError(`${field} must be a whole number of KSh, 0 or more`, field);
  return n;
}

function list(v: unknown, field: string): string[] | undefined {
  if (v === undefined) return undefined;
  if (!Array.isArray(v)) throw new ValidationError(`${field} must be a list`, field);
  if (v.length > 30) throw new ValidationError(`${field} has too many items (max 30)`, field);
  return v
    .map((i) => {
      if (typeof i !== 'string') throw new ValidationError(`${field} items must be text`, field);
      const s = clean(i);
      if (s.length > 300) throw new ValidationError(`${field} items are too long (max 300 characters)`, field);
      return s;
    })
    .filter(Boolean);
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function slugOf(v: unknown, fallbackFrom: string | undefined, required: boolean): string | undefined {
  const raw = typeof v === 'string' && v.trim() ? v : fallbackFrom;
  if (raw === undefined) return undefined;
  const s = slugify(raw);
  if (!s && required) throw new ValidationError('A web address name (slug) could not be made from the title', 'slug');
  return s || undefined;
}

const isUniqueViolation = (e: unknown) => {
  const x = e as { code?: string; cause?: { code?: string }; message?: string };
  return x?.code === '23505' || x?.cause?.code === '23505' || /duplicate key|unique constraint/i.test(x?.message ?? '');
};
const isFkViolation = (e: unknown) => {
  const x = e as { code?: string; cause?: { code?: string }; message?: string };
  return ['23503', '23001'].includes(x?.code ?? '') || ['23503', '23001'].includes(x?.cause?.code ?? '') || /foreign key/i.test(x?.message ?? '');
};
const isBadUuid = (e: unknown) => {
  const x = e as { code?: string; cause?: { code?: string } };
  return x?.code === '22P02' || x?.cause?.code === '22P02';
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const needId = (id: string, what: string) => {
  if (!UUID.test(id)) throw new NotFoundError(`${what} not found`);
};
const COURSE_STATUS = ['draft', 'published', 'archived'] as const;

/* ------------------------------------------------------------------ pathways */

export async function createPathway(db: Db, input: unknown) {
  if (!isObj(input)) throw new ValidationError('Invalid request');
  const title = text(input.title, 'title', { max: 120, required: true })!;
  const slug = slugOf(input.slug, title, true)!;
  const description = text(input.description, 'description', { max: 2000 }) ?? '';
  const published = bool(input.published, 'published') ?? false;
  const [{ next }] = await db
    .select({ next: sql<number>`coalesce(max(${schema.lhPathways.sortOrder}), 0) + 1` })
    .from(schema.lhPathways);
  try {
    const [row] = await db
      .insert(schema.lhPathways)
      .values({ title, slug, description, published, sortOrder: Number(next) })
      .returning();
    return row;
  } catch (e) {
    if (isUniqueViolation(e)) throw new ConflictError('A pathway with that web address already exists');
    throw e;
  }
}

export async function updatePathway(db: Db, id: string, input: unknown) {
  needId(id, 'Pathway');
  if (!isObj(input)) throw new ValidationError('Invalid request');
  const patch: Partial<typeof schema.lhPathways.$inferInsert> = {};
  const title = text(input.title, 'title', { max: 120 });
  if (title !== undefined) {
    if (!title) throw new ValidationError('title is required', 'title');
    patch.title = title;
  }
  if (input.slug !== undefined) patch.slug = slugOf(input.slug, undefined, true);
  const description = text(input.description, 'description', { max: 2000 });
  if (description !== undefined) patch.description = description;
  const published = bool(input.published, 'published');
  if (published !== undefined) patch.published = published;
  if (!Object.keys(patch).length) throw new ValidationError('Nothing to update');
  try {
    const [row] = await db
      .update(schema.lhPathways)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(schema.lhPathways.id, id))
      .returning();
    if (!row) throw new NotFoundError('Pathway not found');
    return row;
  } catch (e) {
    if (isUniqueViolation(e)) throw new ConflictError('A pathway with that web address already exists');
    throw e;
  }
}

export async function deletePathway(db: Db, id: string) {
  needId(id, 'Pathway');
  try {
    const rows = await db.delete(schema.lhPathways).where(eq(schema.lhPathways.id, id)).returning();
    if (!rows.length) throw new NotFoundError('Pathway not found');
  } catch (e) {
    if (isFkViolation(e)) throw new ConflictError('This pathway still has courses. Move or delete them first.');
    throw e;
  }
}

/* ------------------------------------------------------------------- courses */

export async function createCourse(db: Db, input: unknown) {
  if (!isObj(input)) throw new ValidationError('Invalid request');
  const title = text(input.title, 'title', { max: 140, required: true })!;
  const pathwayId = text(input.pathwayId, 'pathwayId', { max: 64, required: true })!;
  const slug = slugOf(input.slug, title, true)!;
  const values = courseFields(input);
  if (values.status === 'published' && !values.description?.trim() && !values.summary?.trim())
    throw new ValidationError('Add a summary or description before publishing', 'summary');
  const [{ next }] = await db
    .select({ next: sql<number>`coalesce(max(${schema.lhCourses.sortOrder}), 0) + 1` })
    .from(schema.lhCourses);
  try {
    const [row] = await db
      .insert(schema.lhCourses)
      .values({ ...values, title, slug, pathwayId, sortOrder: Number(next) })
      .returning();
    return row;
  } catch (e) {
    if (isUniqueViolation(e)) throw new ConflictError('A course with that web address already exists');
    if (isFkViolation(e) || isBadUuid(e))
      throw new ValidationError('Choose a valid pathway', 'pathwayId');
    throw e;
  }
}

function courseFields(input: Input) {
  const out: Partial<typeof schema.lhCourses.$inferInsert> = {};
  const set = <K extends keyof typeof out>(k: K, v: (typeof out)[K] | undefined) => {
    if (v !== undefined) out[k] = v;
  };
  set('summary', text(input.summary, 'summary', { max: 400 }));
  set('description', text(input.description, 'description', { max: 10000 }));
  set('audience', text(input.audience, 'audience', { max: 400 }));
  set('format', text(input.format, 'format', { max: 200 }));
  set('duration', text(input.duration, 'duration', { max: 120 }));
  set('learningOutcomes', list(input.learningOutcomes, 'learningOutcomes'));
  set('prerequisites', list(input.prerequisites, 'prerequisites'));
  set('requiredTools', list(input.requiredTools, 'requiredTools'));
  set('feeKsh', fee(input.feeKsh, 'feeKsh', true));
  set('individualSessionFeeKsh', fee(input.individualSessionFeeKsh, 'individualSessionFeeKsh', true));
  set('enrolmentOpen', bool(input.enrolmentOpen, 'enrolmentOpen'));
  set('individualSessionAvailable', bool(input.individualSessionAvailable, 'individualSessionAvailable'));
  set('consultationAvailable', bool(input.consultationAvailable, 'consultationAvailable'));
  if (input.status !== undefined) {
    if (typeof input.status !== 'string' || !(COURSE_STATUS as readonly string[]).includes(input.status))
      throw new ValidationError('status must be draft, published or archived', 'status');
    out.status = input.status as (typeof COURSE_STATUS)[number];
  }
  return out;
}

export async function updateCourse(db: Db, id: string, input: unknown) {
  needId(id, 'Course');
  if (!isObj(input)) throw new ValidationError('Invalid request');
  const patch = courseFields(input);
  const title = text(input.title, 'title', { max: 140 });
  if (title !== undefined) {
    if (!title) throw new ValidationError('title is required', 'title');
    patch.title = title;
  }
  if (input.slug !== undefined) patch.slug = slugOf(input.slug, undefined, true);
  if (input.pathwayId !== undefined) patch.pathwayId = text(input.pathwayId, 'pathwayId', { max: 64, required: true });
  if (!Object.keys(patch).length) throw new ValidationError('Nothing to update');

  const [existing] = await db.select().from(schema.lhCourses).where(eq(schema.lhCourses.id, id)).limit(1);
  if (!existing) throw new NotFoundError('Course not found');
  const merged = { ...existing, ...patch };
  if (merged.status === 'published' && !merged.description.trim() && !merged.summary.trim())
    throw new ValidationError('Add a summary or description before publishing', 'summary');
  if (merged.enrolmentOpen && merged.status !== 'published')
    throw new ValidationError('Publish the course before opening enrolment', 'enrolmentOpen');

  try {
    const [row] = await db
      .update(schema.lhCourses)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(schema.lhCourses.id, id))
      .returning();
    return row;
  } catch (e) {
    if (isUniqueViolation(e)) throw new ConflictError('A course with that web address already exists');
    if (isFkViolation(e) || isBadUuid(e))
      throw new ValidationError('Choose a valid pathway', 'pathwayId');
    throw e;
  }
}

export async function deleteCourse(db: Db, id: string) {
  needId(id, 'Course');
  try {
    const rows = await db.delete(schema.lhCourses).where(eq(schema.lhCourses.id, id)).returning();
    if (!rows.length) throw new NotFoundError('Course not found');
  } catch (e) {
    if (isFkViolation(e)) throw new ConflictError('This course has learners or bookings; archive it instead.');
    throw e;
  }
}

/* ------------------------------------------------------------------ ordering */

/** Sets the display order to match `ids` (first = top). Unknown or duplicate ids are rejected. */
export async function reorder(db: Db, kind: 'pathways' | 'courses', ids: unknown) {
  if (!Array.isArray(ids) || !ids.length || ids.length > 200 || ids.some((i) => typeof i !== 'string'))
    throw new ValidationError('ids must be a list of ids');
  if ((ids as string[]).some((i) => !UUID.test(i))) throw new ValidationError('Some items no longer exist; refresh and try again');
  if (new Set(ids).size !== ids.length) throw new ValidationError('ids contains duplicates');
  const table = kind === 'pathways' ? schema.lhPathways : schema.lhCourses;
  const found = await db.select({ id: table.id }).from(table).where(inArray(table.id, ids as string[]));
  if (found.length !== ids.length) throw new ValidationError('Some items no longer exist; refresh and try again');
  await Promise.all(
    (ids as string[]).map((id, i) => db.update(table).set({ sortOrder: i + 1 }).where(eq(table.id, id)))
  );
}

/* ------------------------------------------------------------------ settings */

/**
 * Saves fees, consultation options and payment details. Only supplied sections change.
 * The payment number is stored here (not in the repository) and is never shown as "paid" proof.
 */
export async function saveSettings(db: Db, input: unknown) {
  if (!isObj(input)) throw new ValidationError('Invalid request');
  const writes: { key: string; value: unknown }[] = [];

  if (input.fees !== undefined) {
    if (!isObj(input.fees)) throw new ValidationError('fees is invalid', 'fees');
    writes.push({
      key: 'fees',
      value: {
        complete_course: fee(input.fees.completeCourse, 'Complete course fee', false),
        individual_session: fee(input.fees.individualSession, 'Individual session fee', false),
      },
    });
  }

  if (input.consultationOptions !== undefined) {
    const o = input.consultationOptions;
    if (!Array.isArray(o) || o.length > 8) throw new ValidationError('consultationOptions is invalid', 'consultationOptions');
    const seen = new Set<number>();
    const options = o.map((item) => {
      if (!isObj(item)) throw new ValidationError('Each consultation option needs minutes and a fee', 'consultationOptions');
      const minutes = typeof item.minutes === 'string' ? Number(item.minutes) : item.minutes;
      if (typeof minutes !== 'number' || !Number.isInteger(minutes) || minutes < 5 || minutes > 480 || minutes % 5 !== 0)
        throw new ValidationError('Consultation length must be a multiple of 5 minutes (5 to 480)', 'consultationOptions');
      if (seen.has(minutes)) throw new ValidationError('Each consultation length can only be listed once', 'consultationOptions');
      seen.add(minutes);
      return { minutes, fee: fee(item.fee, 'Consultation fee', false) };
    });
    writes.push({ key: 'consultation_options', value: options.sort((a, b) => a.minutes - b.minutes) });
  }

  if (input.payment !== undefined) {
    if (!isObj(input.payment)) throw new ValidationError('payment is invalid', 'payment');
    const method = text(input.payment.method, 'Payment method', { max: 80, required: true })!;
    const number = (text(input.payment.number, 'Payment number', { max: 20 }) ?? '').replace(/[\s-]/g, '');
    if (number && !/^\+?\d{9,15}$/.test(number)) throw new ValidationError('Payment number should contain digits only (9 to 15)', 'number');
    const instructions = text(input.payment.instructions, 'Payment instructions', { max: 1000 }) ?? '';
    writes.push({ key: 'payment', value: { method, number, instructions } });
  }

  if (!writes.length) throw new ValidationError('Nothing to update');
  for (const w of writes) {
    await db
      .insert(schema.lhSettings)
      .values({ key: w.key, value: w.value })
      .onConflictDoUpdate({ target: schema.lhSettings.key, set: { value: w.value, updatedAt: new Date() } });
  }
}
