import { createHash, randomUUID } from 'crypto';
import { apiError, apiJson, ApiException, requestId } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/auth';
import { generationResult, validateReadyProject } from '@/lib/api/generation';
import { createAdminClient } from '@/lib/supabase/admin';
import { assertOwnedPath } from '@/lib/api/project';
import { checkMaskedChange, inspectImage, normalizeMask, normalizeOriginal, trustedComposite } from '@/lib/image/trusted-composite';
import { imageProviderStrategy, runImageEdit, ProviderError } from '@/lib/image/providers';
import { buildTrustedPrompt, LEGACY_PROMPT_VERSION, PROMPT_VERSION } from '@/lib/image/prompt';
import type { ClimateData, GardenRenderPlan, PreferenceAnswers, SceneAnalysis } from '@/types';

export const maxDuration = 120;

export async function POST(request: Request, { params }: { params: { jobId: string } }) {
  const id = requestId(request);
  let admin: ReturnType<typeof createAdminClient> = null;
  let job: any = null;
  try {
    const { supabase, user } = await requireUser();
    const { data } = await supabase.from('generation_jobs').select('*').eq('id', params.jobId).maybeSingle();
    job = data;
    if (!job) throw new ApiException(404, 'GENERATION_NOT_FOUND', 'Generation not found.');
    if (job.status === 'succeeded' || job.status === 'failed' || job.status === 'expired') return apiJson(await generationResult(supabase as any, job, true), 200, id);
    if (job.status !== 'reserved') throw new ApiException(409, 'GENERATION_ALREADY_RUNNING', 'Generation is already processing.');
    admin = createAdminClient();
    if (!admin) throw new ApiException(503, 'BACKEND_NOT_CONFIGURED', 'Generation backend is unavailable.');
    if (new Date(job.expires_at).getTime() <= Date.now()) throw new ApiException(504, 'GENERATION_EXPIRED', 'Generation reservation expired.');
    const { data: claimed } = await admin.from('generation_jobs').update({ status: 'processing', started_at: new Date().toISOString() } as any).eq('id', job.id).eq('status', 'reserved').select('*').maybeSingle();
    if (!claimed) throw new ApiException(409, 'GENERATION_ALREADY_RUNNING', 'Generation is already processing.');
    job = claimed;
    const { data: project } = await admin.from('garden_plans').select('*').eq('id', job.garden_plan_id).eq('user_id', user.id).maybeSingle();
    if (!project) throw new ApiException(404, 'PROJECT_NOT_FOUND', 'Project not found.');
    validateReadyProject(project);
    assertOwnedPath(project.original_path!, user.id, project.id, 'original');
    assertOwnedPath(project.mask_path!, user.id, project.id, 'mask');
    const [originalObject, maskObject] = await Promise.all([
      admin.storage.from('garden-assets').download(project.original_path!), admin.storage.from('garden-assets').download(project.mask_path!),
    ]);
    if (originalObject.error || maskObject.error || !originalObject.data || !maskObject.data) throw new ApiException(422, 'ASSET_DOWNLOAD_FAILED', 'Generation assets are unavailable.');
    const originalBytes = Buffer.from(await originalObject.data.arrayBuffer());
    const maskBytes = Buffer.from(await maskObject.data.arrayBuffer());
    const { data: assetRows } = await (admin as any).from('asset_uploads').select('*').eq('garden_plan_id', project.id).in('path', [project.original_path, project.mask_path]);
    if (!assetRows || assetRows.length !== 2) throw new ApiException(422, 'ASSET_METADATA_MISSING', 'Generation asset metadata is missing.');
    for (const [path, bytes] of [[project.original_path, originalBytes], [project.mask_path, maskBytes]] as const) {
      const metadata = assetRows.find((row: any) => row.path === path);
      const decoded = await inspectImage(bytes, { width: metadata.width, height: metadata.height });
      const mime = decoded.format === 'jpeg' ? 'image/jpeg' : `image/${decoded.format}`;
      if (bytes.length !== metadata.size_bytes || createHash('sha256').update(bytes).digest('hex').toLowerCase() !== metadata.checksum.toLowerCase() || mime !== metadata.content_type) throw new ApiException(422, 'ASSET_CONTENT_MISMATCH', 'Generation asset content does not match its authorization.');
    }
    const original = await normalizeOriginal(originalBytes);
    const improvementsEnabled = process.env.GARDEN_GEN_IMPROVEMENTS_ENABLED === 'true';
    const providerStrategy = imageProviderStrategy();
    const mask = await normalizeMask(maskBytes, original.width, original.height, improvementsEnabled);
    const promptVersion = improvementsEnabled ? PROMPT_VERSION : LEGACY_PROMPT_VERSION;
    const renderPlan = project.render_plan as unknown as GardenRenderPlan;
    const prompt = buildTrustedPrompt(renderPlan, improvementsEnabled ? {
      sceneAnalysis: project.scene_analysis as SceneAnalysis | null,
      climateData: project.climate_data as ClimateData | null,
      preferences: project.preferences as PreferenceAnswers | null,
      imageSize: { width: original.width, height: original.height },
    } : undefined);
    const generated = await runImageEdit({ original: original.buffer, mask: mask.providerMask, editMask: mask.editMask, prompt, width: original.width, height: original.height, improvementsEnabled }, undefined, undefined, providerStrategy);
    if (improvementsEnabled) await inspectImage(generated.output.image, { width: original.width, height: original.height });
    const finalImage = await trustedComposite(original.buffer, generated.output.image, mask.alpha, original.width, original.height);
    const consistency = await checkMaskedChange(original.buffer, finalImage, mask.hardAlpha, original.width, original.height);
    if (improvementsEnabled && !consistency.passed) throw new ApiException(502, 'GENERATED_IMAGE_INCONSISTENT', 'Generated image did not preserve or update the requested areas reliably.');
    const resultPath = `${user.id}/${project.id}/preview/${randomUUID()}.png`;
    const upload = await admin.storage.from('garden-assets').upload(resultPath, finalImage, { contentType: 'image/png', upsert: false });
    if (upload.error) throw new ApiException(502, 'RESULT_UPLOAD_FAILED', 'Generated image could not be saved.');
    const now = new Date().toISOString();
    const projectUpdate = await admin.from('garden_plans').update({ result_path: resultPath, credibility: 'high', status: 'generated', prompt_version: promptVersion, rule_version: 'v1', source_metadata: { provider: generated.output.provider, model: generated.output.model, providerStrategy, promptVersion, sizeStrategy: generated.output.sizeStrategy, improvementsEnabled, maskAreaRatio: mask.areaRatio, maskedChangeRate: consistency.changedRate } } as any).eq('id', project.id).eq('user_id', user.id);
    if (projectUpdate.error) { await admin.storage.from('garden-assets').remove([resultPath]); throw new ApiException(502, 'PROJECT_UPDATE_FAILED', 'Generated image could not be attached to the project.'); }
    const completed = await admin.from('generation_jobs').update({ status: 'succeeded', provider: generated.output.provider, fallback_provider: generated.usedFallback ? 'dashscope' : null, result_path: resultPath, completed_at: now } as any).eq('id', job.id).eq('status', 'processing').select('*').single();
    if (completed.error) throw completed.error;
    return apiJson(await generationResult(supabase as any, completed.data, true), 200, id);
  } catch (error) {
    if (admin && job?.id) {
      const expired = error instanceof ApiException && error.status === 504;
      await admin.from('generation_jobs').update({ status: expired ? 'expired' : 'failed', error_code: error instanceof ProviderError ? `PROVIDER_${error.category.toUpperCase()}` : error instanceof ApiException ? error.code : 'GENERATION_FAILED', error_message: null, completed_at: new Date().toISOString() } as any).eq('id', job.id).in('status', ['reserved','processing']);
    }
    if (error instanceof ProviderError) return apiError(new ApiException(error.category === 'timeout' ? 504 : 502, error.category === 'timeout' ? 'GENERATION_TIMEOUT' : 'PROVIDER_FAILED', 'Image generation did not complete.'), id);
    return apiError(error, id);
  }
}
