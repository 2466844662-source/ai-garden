import { randomUUID } from 'crypto';
import { apiError, apiJson, ApiException, requestId } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/auth';
import { assetSchema } from '@/lib/api/schemas';

const extension: Record<string,string> = { 'image/jpeg':'jpg', 'image/png':'png', 'image/webp':'webp' };
export async function POST(request: Request, { params }: { params: { projectId: string } }) {
  const id = requestId(request);
  try {
    const body = assetSchema.parse(await request.json());
    const { supabase, user } = await requireUser();
    const { data: project } = await supabase.from('garden_plans').select('id').eq('id', params.projectId).maybeSingle();
    if (!project) throw new ApiException(404, 'PROJECT_NOT_FOUND', 'Project not found.');
    const path = `${user.id}/${params.projectId}/${body.kind}/${randomUUID()}.${extension[body.contentType]}`;
    const { data, error } = await supabase.storage.from('garden-assets').createSignedUploadUrl(path);
    if (error || !data) throw new ApiException(502, 'SIGNED_UPLOAD_FAILED', 'Upload authorization could not be created.');
    const metadata = await (supabase as any).from('asset_uploads').insert({ path, user_id: user.id, garden_plan_id: params.projectId, kind: body.kind, content_type: body.contentType, size_bytes: body.sizeBytes, width: body.width, height: body.height, checksum: body.checksum });
    if (metadata.error) throw new ApiException(502, 'ASSET_METADATA_FAILED', 'Upload metadata could not be saved.');
    return apiJson({ path, uploadToken: data.token, expiresAt: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString() }, 201, id);
  } catch (error) { return apiError(error, id); }
}
