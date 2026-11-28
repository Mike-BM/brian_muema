import { adminRoute, readJson } from '@/lib/learning-hub-admin-api';
import { createPathway } from '@/lib/learning-hub-admin-service';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  return adminRoute(async (db) => createPathway(db, await readJson(request)), 201);
}
