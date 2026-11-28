import { adminRoute, readJson } from '@/lib/learning-hub-admin-api';
import { saveSettings } from '@/lib/learning-hub-admin-service';
import { getSettings } from '@/lib/learning-hub-queries';

export const dynamic = 'force-dynamic';

export async function PUT(request: Request) {
  return adminRoute(async (db) => {
    await saveSettings(db, await readJson(request));
    return getSettings(db);
  });
}
