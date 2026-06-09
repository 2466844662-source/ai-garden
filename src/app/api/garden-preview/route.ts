import { NextResponse } from 'next/server';
import { generateAliyunEditedGardenImage, isAliyunImageEditConfigured } from '@/lib/aliyun-image';
import { buildGardenImageEditPrompt, buildGardenPreviewPrompt, generateGardenImage, isStabilityConfigured } from '@/lib/stability';
import { generateZhipuGardenImage, isZhipuConfigured } from '@/lib/domestic-ai';
import type { GardenPreviewRequest, GardenPreviewResponse, GardenPreviewSourceType } from '@/types';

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
        error: 'Invalid garden preview request.',
      },
      { status: 400 }
    );
  }

  const prompt = buildGardenPreviewPrompt(brief);
  const editPrompt = buildGardenImageEditPrompt(brief);
  const editedImage = await generateAliyunEditedGardenImage({
    baseImage: brief.photoPreview,
    prompt: editPrompt,
  });
  const conceptImage = editedImage ? null : (await generateGardenImage(prompt)) || (await generateZhipuGardenImage(prompt));
  const imageBase64 = editedImage || conceptImage;
  const sourceType: GardenPreviewSourceType = editedImage ? 'image-edit' : conceptImage ? 'text-to-image' : 'placeholder';
  const configured = isAliyunImageEditConfigured() || isStabilityConfigured() || isZhipuConfigured();

  return NextResponse.json<GardenPreviewResponse>({
    imageBase64,
    prompt: editedImage ? editPrompt : prompt,
    configured,
    sourceType,
    error: imageBase64 ? undefined : 'Image generation is not configured or failed.',
  });
}
