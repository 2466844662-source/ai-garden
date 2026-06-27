import { NextResponse } from 'next/server';
import { generateAliyunEditedGardenImage, isAliyunImageEditConfigured } from '@/lib/aliyun-image';
import { buildGardenImageEditPrompt, buildGardenPreviewPrompt, generateGardenImage, isStabilityConfigured } from '@/lib/stability';
import { generateZhipuGardenImage, isZhipuConfigured } from '@/lib/domestic-ai';
import { buildGardenRenderPlan } from '@/lib/render-plan';
import { inspectImage, normalizeMask, normalizeOriginal, trustedComposite } from '@/lib/image/trusted-composite';
import type { GardenPreviewRequest, GardenPreviewResponse, GardenPreviewSourceType, RenderCredibility } from '@/types';

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error || 'Unknown error');
}

function dataUrlToBuffer(value?: string | null) {
  if (!value?.startsWith('data:image')) return null;
  const base64 = value.split(',')[1];
  return base64 ? Buffer.from(base64, 'base64') : null;
}

export async function POST(request: Request) {
  let brief: GardenPreviewRequest;

  try {
    brief = (await request.json()) as GardenPreviewRequest;
  } catch {
    return NextResponse.json<GardenPreviewResponse>(
      {
        imageBase64: null,
        prompt: '',
        configured: false,
        sourceType: 'placeholder',
        credibility: 'low',
        renderPlan: { items: [], allowedPlantIds: [], maskRequired: true, constraints: [] },
        error: 'Invalid garden preview request.',
      },
      { status: 400, headers: { Deprecation: 'true', Sunset: 'Wed, 01 Jul 2026 00:00:00 GMT', Link: '</api/v1/generations>; rel="successor-version"' } }
    );
  }

  const prompt = buildGardenPreviewPrompt(brief);
  const renderPlan = buildGardenRenderPlan(brief);
  const errors: string[] = [];
  let editedImage: string | null = null;
  let conceptImage: string | null = null;
  let editPrompt = buildGardenImageEditPrompt(brief);
  const originalBytes = dataUrlToBuffer(brief.photoPreview);
  const maskBytes = dataUrlToBuffer(brief.maskImage);
  let original: Awaited<ReturnType<typeof normalizeOriginal>> | null = null;
  let mask: Awaited<ReturnType<typeof normalizeMask>> | null = null;
  if (originalBytes && maskBytes) {
    try {
      original = await normalizeOriginal(originalBytes);
      mask = await normalizeMask(maskBytes, original.width, original.height, true);
      editPrompt = buildGardenImageEditPrompt(brief, { width: original.width, height: original.height });
    } catch (error) {
      errors.push(`Preview input normalization: ${errorMessage(error)}`);
    }
  }
  const canRunHighCredibilityEdit = Boolean(
    brief.photoPreview?.startsWith('data:image') &&
    brief.maskImage?.startsWith('data:image') &&
    brief.confirmedPlacements?.length &&
    original &&
    mask
  );

  if (isAliyunImageEditConfigured() && canRunHighCredibilityEdit) {
    try {
      console.info('preview_dashscope_edit_started', { promptLength: editPrompt.length, hasPerspective: Boolean(renderPlan.perspective), items: renderPlan.items.length });
      editedImage = await generateAliyunEditedGardenImage({
        baseImage: brief.photoPreview,
        maskImage: brief.maskImage,
        prompt: editPrompt,
      });
      if (editedImage && original && mask) {
        const generated = Buffer.from(editedImage, 'base64');
        await inspectImage(generated);
        const composited = await trustedComposite(original.buffer, generated, mask.alpha, original.width, original.height);
        editedImage = composited.toString('base64');
      }
    } catch (error) {
      errors.push(`DashScope image edit: ${errorMessage(error)}`);
    }
  } else if (!canRunHighCredibilityEdit) {
    errors.push('DashScope image edit: source photo, painted mask, and confirmed plant placements are required for high-confidence reference image.');
  } else {
    errors.push('DashScope image edit: API key is not configured.');
  }

  const shouldTryLowCredibilityFallback = !canRunHighCredibilityEdit;
  if (!editedImage && shouldTryLowCredibilityFallback) {
    if (isStabilityConfigured()) {
      try {
        conceptImage = await generateGardenImage(prompt);
        if (!conceptImage) errors.push('Stability AI: no image returned.');
      } catch (error) {
        errors.push(`Stability AI: ${errorMessage(error)}`);
      }
    } else {
      errors.push('Stability AI: API key is not configured.');
    }
  }

  if (!editedImage && !conceptImage && shouldTryLowCredibilityFallback) {
    if (isZhipuConfigured()) {
      try {
        conceptImage = await generateZhipuGardenImage(prompt);
        if (!conceptImage) errors.push('Zhipu image generation: no image returned.');
      } catch (error) {
        errors.push(`Zhipu image generation: ${errorMessage(error)}`);
      }
    } else {
      errors.push('Zhipu image generation: API key is not configured.');
    }
  }

  const imageBase64 = editedImage || conceptImage;
  const sourceType: GardenPreviewSourceType = editedImage ? 'image-edit' : conceptImage ? 'text-to-image' : 'placeholder';
  const credibility: RenderCredibility = editedImage ? 'high' : conceptImage ? 'low' : 'low';
  const configured = isAliyunImageEditConfigured() || isStabilityConfigured() || isZhipuConfigured();

  return NextResponse.json<GardenPreviewResponse>({
    imageBase64,
    prompt: editedImage ? editPrompt : prompt,
    configured,
    sourceType,
    credibility,
    renderPlan,
    error: imageBase64 ? undefined : errors.join(' | '),
  }, { headers: { Deprecation: 'true', Sunset: 'Wed, 01 Jul 2026 00:00:00 GMT', Link: '</api/v1/generations>; rel="successor-version"' } });
}
