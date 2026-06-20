import { apiError, apiJson, requestId } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/auth';
import { createProjectSchema } from '@/lib/api/schemas';

export async function POST(request: Request) {
  const id = requestId(request);
  try {
    const body = createProjectSchema.parse(await request.json());
    const { supabase } = await requireUser();
    const { data, error } = await (supabase as any).rpc('create_v1_garden_plan', { p_title: body.title || null, p_draft_version: body.draftVersion });
    if (error) throw error;
    const row: any = data;
    return apiJson({ project: { id: row.id, status: 'draft', title: row.title, createdAt: row.created_at, updatedAt: row.updated_at } }, 201, id);
  } catch (error) { return apiError(error, id); }
}
