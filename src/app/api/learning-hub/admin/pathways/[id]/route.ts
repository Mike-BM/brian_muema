import { adminRoute, readJson } from '@/lib/learning-hub-admin-api';
import { deletePathway, updatePathway } from '@/lib/learning-hub-admin-service';

export const dynamic = 'force-dynamic';

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  return adminRoute(async (db) => updatePathway(db, id, await readJson(request)));
}

export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  return adminRoute(async (db) => deletePathway(db, id));
}
