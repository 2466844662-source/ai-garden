import { apiError, apiJson, ApiException, requestId } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/auth';
import { generationSchema } from '@/lib/api/schemas';
import { generationResult, hashRequest, validateReadyProject } from '@/lib/api/generation';
import { readQuota } from '@/lib/api/quota';

export async function POST(request: Request) {
  const id = requestId(request);
  try {
    const key = request.headers.get('idempotency-key')?.trim();
    if (!key || key.length > 200) throw new ApiException(400, 'IDEMPOTENCY_KEY_REQUIRED', 'A valid Idempotency-Key header is required.');
    const body = generationSchema.parse(await request.json());
    const { supabase } = await requireUser();
    const { data: project } = await supabase.from('garden_plans').select('id,original_path,mask_path,planting_placements,render_plan').eq('id', body.projectId).maybeSingle();
    if (!project) throw new ApiException(404, 'PROJECT_NOT_FOUND', 'Project not found.');
    validateReadyProject(project);
    const requestHash = hashRequest(body);
    const { data: existing } = await (supabase as any).from('generation_jobs').select('*').eq('idempotency_key', key).maybeSingle();
    if (existing) {
      if (existing.request_hash !== requestHash) throw new ApiException(409, 'IDEMPOTENCY_CONFLICT', 'The idempotency key was already used for another request.');
      return apiJson({ generation: await generationResult(supabase as any, existing), quota: await readQuota(supabase) }, 200, id);
    }
    const { data, error } = await (supabase as any).rpc('reserve_generation_job', { p_project_id: body.projectId, p_idempotency_key: key, p_request_hash: requestHash });
    if (error) throw error;
    return apiJson({ generation: await generationResult(supabase as any, data), quota: await readQuota(supabase) }, 201, id);
  } catch (error) { return apiError(error, id); }
}
