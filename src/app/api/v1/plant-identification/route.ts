import { createHash } from 'crypto';
import { z } from 'zod';
import { apiError, apiJson, ApiException, requestId } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/auth';
import { assertOwnedPath } from '@/lib/api/project';
import { inspectImage } from '@/lib/image/trusted-composite';

const pathSchema = z.object({ projectId: z.string().uuid(), imagePath: z.string().min(1).max(500) }).strict();
const PLANTNET_URL = 'https://my-api.plantnet.org/v2/identify/all';

export async function POST(request: Request) {
  const id = requestId(request);
  try {
    const { supabase, user } = await requireUser();
    const limit = await (supabase as any).rpc('consume_external_api_limit', { p_api: 'plantnet', p_limit: 10, p_window_minutes: 60 });
    if (limit.error) throw limit.error;
    if (!limit.data) throw new ApiException(429, 'PLANTNET_RATE_LIMIT', 'Plant identification rate limit reached.');
    let image: Blob;
    if (request.headers.get('content-type')?.includes('multipart/form-data')) {
      const form = await request.formData();
      const file = form.get('image');
      if (!(file instanceof File) || file.size > 10 * 1024 * 1024) throw new ApiException(413, 'IMAGE_TOO_LARGE', 'A valid image up to 10 MB is required.');
      image = file;
    } else {
      const body = pathSchema.parse(await request.json());
      assertOwnedPath(body.imagePath, user.id, body.projectId, 'original');
      const { data: project } = await supabase.from('garden_plans').select('id,original_path').eq('id', body.projectId).eq('original_path', body.imagePath).maybeSingle();
      if (!project) throw new ApiException(404, 'ASSET_NOT_FOUND', 'Image not found.');
      const downloaded = await supabase.storage.from('garden-assets').download(body.imagePath);
      if (downloaded.error || !downloaded.data) throw new ApiException(404, 'ASSET_NOT_FOUND', 'Image not found.');
      image = downloaded.data;
    }
    const bytes = Buffer.from(await image.arrayBuffer());
    await inspectImage(bytes);
    const key = process.env.PLANTNET_API_KEY;
    if (!key) throw new ApiException(503, 'PLANTNET_NOT_CONFIGURED', 'Plant identification is unavailable.');
    const form = new FormData();
    form.append('images', new Blob([bytes], { type: image.type || 'image/jpeg' }), 'garden-image');
    form.append('organs', 'auto');
    const response = await fetch(`${PLANTNET_URL}?api-key=${encodeURIComponent(key)}`, { method: 'POST', body: form, signal: AbortSignal.timeout(20_000) });
    if (!response.ok) throw new ApiException(502, 'PLANTNET_FAILED', 'Plant identification did not complete.');
    const data = await response.json() as any;
    const plants = (Array.isArray(data.results) ? data.results : []).slice(0, 8).map((result: any) => {
      const scientificName = String(result?.species?.scientificNameWithoutAuthor || result?.species?.scientificName || 'Unknown');
      return { id: createHash('sha256').update(scientificName).digest('hex').slice(0, 16), commonName: String(result?.species?.commonNames?.[0] || scientificName), scientificName, score: Math.max(0, Math.min(1, Number(result?.score || 0))) };
    });
    return apiJson({ plants }, 200, id);
  } catch (error) { return apiError(error, id); }
}
