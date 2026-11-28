import { adminRoute } from '@/lib/learning-hub-admin-api';
import { getSettings, listPathwaysWithCourses } from '@/lib/learning-hub-queries';

export const dynamic = 'force-dynamic';

export async function GET() {
  return adminRoute(async (db) => ({
    pathways: await listPathwaysWithCourses(db, { publishedOnly: false }),
    settings: await getSettings(db),
  }));
}
