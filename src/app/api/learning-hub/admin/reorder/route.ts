import { adminRoute, readJson } from '@/lib/learning-hub-admin-api';
import { reorder } from '@/lib/learning-hub-admin-service';
import { ValidationError } from '@/lib/learning-hub-admin-service';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  return adminRoute(async (db) => {
    const body = (await readJson(request)) as { kind?: string; ids?: unknown };
    if (body?.kind !== 'pathways' && body?.kind !== 'courses') throw new ValidationError('kind must be pathways or courses');
    await reorder(db, body.kind, body.ids);
  });
}
