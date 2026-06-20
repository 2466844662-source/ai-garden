import { apiError, apiJson, ApiException, requestId } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/auth';
import { generationResult } from '@/lib/api/generation';
import { readQuota } from '@/lib/api/quota';
import { createAdminClient } from '@/lib/supabase/admin';

export async function GET(request: Request, { params }: { params: { jobId: string } }) {
  const id = requestId(request);
  try {
    const { supabase } = await requireUser();
    const { data: found } = await supabase.from('generation_jobs').select('*').eq('id', params.jobId).maybeSingle();
    let job: any = found;
    if (!job) throw new ApiException(404, 'GENERATION_NOT_FOUND', 'Generation not found.');
    if (['reserved','processing'].includes(job.status) && new Date(job.expires_at).getTime() <= Date.now()) {
      const admin = createAdminClient();
      if (admin) {
        const expired = await (admin as any).from('generation_jobs').update({ status: 'expired', error_code: 'JOB_EXPIRED', completed_at: new Date().toISOString() }).eq('id', job.id).in('status', ['reserved','processing']).select('*').maybeSingle();
        if (expired.data) job = expired.data;
      }
    }
    return apiJson({ generation: await generationResult(supabase as any, job, true), quota: await readQuota(supabase) }, 200, id);
  } catch (error) { return apiError(error, id); }
}
