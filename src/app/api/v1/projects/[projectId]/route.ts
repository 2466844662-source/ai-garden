import { apiError, apiJson, ApiException, requestId } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/auth';
import { updateProjectSchema } from '@/lib/api/schemas';
import { assertOwnedPath, listAllObjects } from '@/lib/api/project';
import { createAdminClient } from '@/lib/supabase/admin';

const columns: Record<string, string> = { title:'title', status:'status', location:'location_data', climate:'climate_data', preferences:'preferences', scene:'scene_analysis', identifiedPlants:'identified_plants', recommendations:'plant_recommendations', concept:'design_concept', perspective:'perspective', placements:'planting_placements', analysis:'garden_analysis', renderPlan:'render_plan', originalPath:'original_path', maskPath:'mask_path' };

export async function PATCH(request: Request, { params }: { params: { projectId: string } }) {
  const id = requestId(request);
  try {
    const body = updateProjectSchema.parse(await request.json());
    const { supabase, user } = await requireUser();
    if (body.originalPath) assertOwnedPath(body.originalPath, user.id, params.projectId, 'original');
    if (body.maskPath) assertOwnedPath(body.maskPath, user.id, params.projectId, 'mask');
    const submittedPaths = [body.originalPath, body.maskPath].filter(Boolean) as string[];
    if (submittedPaths.length) {
      const { data: uploads } = await (supabase as any).from('asset_uploads').select('path').eq('garden_plan_id', params.projectId).in('path', submittedPaths);
      if (!uploads || uploads.length !== submittedPaths.length) throw new ApiException(422, 'UNAUTHORIZED_ASSET_PATH', 'Asset path was not authorized by this project.');
    }
    if (body.renderPlan && body.placements) {
      const allowed = new Set(body.renderPlan.allowedPlantIds);
      if (body.renderPlan.items.some((item) => !allowed.has(item.plantId)) || body.placements.some((item) => !allowed.has(item.plantId))) throw new ApiException(422, 'INVALID_PLANT_REFERENCE', 'Render plan contains an unapproved plant.');
    }
    const payload = Object.fromEntries(Object.entries(columns).flatMap(([input, db]) => input in body ? [[db, (body as any)[input]]] : []));
    const { data, error } = await (supabase as any).from('garden_plans').update(payload).eq('id', params.projectId).eq('updated_at', body.updatedAt).select('id,title,status,created_at,updated_at').maybeSingle();
    if (error) throw error;
    if (!data) {
      const { data: exists } = await supabase.from('garden_plans').select('id').eq('id', params.projectId).maybeSingle();
      throw new ApiException(exists ? 409 : 404, exists ? 'PROJECT_VERSION_CONFLICT' : 'PROJECT_NOT_FOUND', exists ? 'The project was updated elsewhere.' : 'Project not found.');
    }
    return apiJson({ project: data }, 200, id);
  } catch (error) { return apiError(error, id); }
}

export async function DELETE(request: Request, { params }: { params: { projectId: string } }) {
  const id = requestId(request);
  try {
    const { supabase, user } = await requireUser();
    const { data: project } = await supabase.from('garden_plans').select('id').eq('id', params.projectId).maybeSingle();
    if (!project) throw new ApiException(404, 'PROJECT_NOT_FOUND', 'Project not found.');
    const admin = createAdminClient();
    if (!admin) throw new ApiException(503, 'STORAGE_NOT_CONFIGURED', 'Storage cleanup is unavailable.');
    const audit = await (admin as any).from('deletion_audits').insert({ user_id: user.id, target_type: 'project', target_id: params.projectId, status: 'started' }).select('id').single();
    try {
      const prefix = `${user.id}/${params.projectId}`;
      const paths = await listAllObjects(admin.storage.from('garden-assets') as any, prefix);
      if (paths.length) { const { error } = await admin.storage.from('garden-assets').remove(paths); if (error) throw error; }
      const { error } = await supabase.from('garden_plans').delete().eq('id', params.projectId); if (error) throw error;
      if (audit.data) await (admin as any).from('deletion_audits').update({ status: 'completed', completed_at: new Date().toISOString() }).eq('id', audit.data.id);
    } catch {
      if (audit.data) await (admin as any).from('deletion_audits').update({ status: 'failed', error_code: 'PROJECT_DELETE_FAILED' }).eq('id', audit.data.id);
      throw new ApiException(502, 'PROJECT_DELETE_FAILED', 'Project deletion did not complete and can be retried.');
    }
    return new Response(null, { status: 204, headers: { 'x-request-id': id } });
  } catch (error) { return apiError(error, id); }
}
