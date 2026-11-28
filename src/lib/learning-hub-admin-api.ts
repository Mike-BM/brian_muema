import 'server-only';
import { cookies } from 'next/headers';
import { ADMIN_COOKIE, verifySessionToken } from '@/lib/admin-auth';
import { jsonNoCache } from '@/lib/github';
import { getDb, isDatabaseConfigured } from '@/db';
import type { Db } from './learning-hub-queries';
import { ConflictError, NotFoundError, ValidationError } from './learning-hub-admin-service';

/**
 * Shared wrapper for admin Learning Hub route handlers.
 * Checks the signed admin session itself (the proxy also does), so a handler is never reachable
 * without it, then maps service errors to clean JSON responses that never leak internals.
 */
export async function adminRoute(fn: (db: Db) => Promise<unknown>, okStatus = 200) {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!(await verifySessionToken(token))) return jsonNoCache({ error: 'Unauthorized' }, 401);
  if (!isDatabaseConfigured()) {
    return jsonNoCache({ error: 'The Learning Hub database is not connected yet (DATABASE_URL is missing).' }, 503);
  }
  try {
    const data = await fn(getDb() as unknown as Db);
    return jsonNoCache({ ok: true, data: data ?? null }, okStatus);
  } catch (e) {
    if (e instanceof ValidationError) return jsonNoCache({ error: e.message, field: e.field }, 400);
    if (e instanceof NotFoundError) return jsonNoCache({ error: e.message }, 404);
    if (e instanceof ConflictError) return jsonNoCache({ error: e.message }, 409);
    console.error('learning-hub admin error', e);
    return jsonNoCache({ error: 'Something went wrong. Please try again.' }, 500);
  }
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ValidationError('Invalid request body');
  }
}
