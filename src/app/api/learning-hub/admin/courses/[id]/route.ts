import { adminRoute, readJson } from '@/lib/learning-hub-admin-api';
import { deleteCourse, updateCourse } from '@/lib/learning-hub-admin-service';

export const dynamic = 'force-dynamic';

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  return adminRoute(async (db) => updateCourse(db, id, await readJson(request)));
}

export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  return adminRoute(async (db) => deleteCourse(db, id));
}
