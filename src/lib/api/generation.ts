import { createHash, randomUUID } from 'crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { ApiException } from './errors';
import { readQuota } from './quota';

export const hashRequest = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');

export async function generationResult(supabase: SupabaseClient<any>, job: any, withUrl = false) {
  const quota = await readQuota(supabase);
  let imageUrl: string | undefined;
  if (withUrl && job.result_path) {
    const { data } = await supabase.storage.from('garden-assets').createSignedUrl(job.result_path, 300);
    imageUrl = data?.signedUrl;
  }
  return {
    jobId: job.id, projectId: job.garden_plan_id, status: job.status,
    ...(job.provider ? { provider: job.provider } : {}), usedFallback: Boolean(job.fallback_provider),
    ...(job.result_path ? { imagePath: job.result_path } : {}), ...(imageUrl ? { imageUrl } : {}),
    quotaRemaining: quota.remaining, credibility: 'high' as const,
    ...(job.error_code ? { error: { code: job.error_code, message: 'Generation did not complete.', requestId: randomUUID() } } : {}),
  };
}

export function validateReadyProject(project: any) {
  if (!project.original_path || !project.mask_path) throw new ApiException(422, 'ASSETS_REQUIRED', 'An original image and mask are required.');
  const placements = project.planting_placements;
  const plan = project.render_plan;
  if (!Array.isArray(placements) || !placements.length || !plan || !Array.isArray(plan.items) || !plan.items.length || !Array.isArray(plan.allowedPlantIds)) throw new ApiException(422, 'RENDER_PLAN_REQUIRED', 'Confirmed placements and a render plan are required.');
  const allowed = new Set(plan.allowedPlantIds);
  if (placements.some((item: any) => !item || !allowed.has(item.plantId) || item.x < 0 || item.x > 100 || item.y < 0 || item.y > 100) || plan.items.some((item: any) => !allowed.has(item.plantId))) throw new ApiException(422, 'INVALID_RENDER_PLAN', 'Render plan references are invalid.');
}
