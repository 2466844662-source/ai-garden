import { apiError, apiJson, requestId } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/auth';
import { trendsQuerySchema } from '@/lib/v11/schemas';
import { buildTrendRecommendations } from '@/lib/v11/trends';

export async function GET(request: Request) {
  const id = requestId(request);
  try {
    const { supabase } = await requireUser();
    const url = new URL(request.url);
    const query = trendsQuerySchema.parse(Object.fromEntries(url.searchParams.entries()));
    const { data, error } = await (supabase as any).from('regional_rankings').select('subject_type,subject_id,local_trend_score,source_summary,updated_at').eq('region', query.region).eq('is_active', true);
    if (error) throw error;
    const avoid = query.avoid ? query.avoid.split(',').map((item) => item.trim()).filter(Boolean) : [];
    const recommendations = buildTrendRecommendations({ region: query.region, rankings: data || [], climate: query.climate, sun: query.sun, water: query.water, maintenance: query.maintenance, avoid, limit: query.limit });
    return apiJson({ trends: recommendations }, 200, id);
  } catch (error) { return apiError(error, id); }
}
