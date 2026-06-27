import OpenAI, { toFile } from 'openai';
import sharp from 'sharp';
import { generateAliyunEditedGardenImage } from '@/lib/aliyun-image';

export type ProviderName = 'openai' | 'dashscope';
export type ProviderStrategy = 'openai-primary' | 'dashscope';
export type ProviderOutputSize = '1024x1024' | '1536x1024' | '1024x1536';
export type ImageEditInput = { original: Buffer; mask: Buffer; editMask?: Buffer; prompt: string; width: number; height: number; improvementsEnabled?: boolean };
export type ImageEditOutput = { image: Buffer; provider: ProviderName; model: string; sizeStrategy: string };

export class ProviderError extends Error {
  constructor(message: string, public category: 'timeout'|'rate_limit'|'server'|'input'|'auth'|'content'|'invalid', public status?: number) { super(message); }
  get retryable() { return this.category === 'timeout' || this.category === 'rate_limit' || this.category === 'server'; }
}

export interface ImageEditProvider { name: ProviderName; edit(input: ImageEditInput): Promise<ImageEditOutput> }

export function classifyProviderError(status: number, message = '', code = ''): ProviderError['category'] {
  if (/ENOTFOUND|ECONNRESET|ECONNREFUSED|EAI_AGAIN|AbortError/i.test(`${message} ${code}`)) return 'timeout';
  if (status === 408 || /timeout/i.test(message)) return 'timeout';
  if (status === 429) return 'rate_limit';
  if (status >= 500) return 'server';
  if (status === 401 || status === 403) return 'auth';
  if (/content|safety|moderation|policy/i.test(message)) return 'content';
  return 'input';
}

export function selectOutputSize(width: number, height: number): ProviderOutputSize {
  if (width > height) return '1536x1024';
  if (height > width) return '1024x1536';
  return '1024x1024';
}

function outputDimensions(size: ProviderOutputSize) {
  const [width, height] = size.split('x').map(Number);
  return { width, height };
}

export async function validateProviderMask(mask: Buffer, width: number, height: number) {
  const image = sharp(mask, { failOn: 'error' });
  const metadata = await image.metadata();
  if (metadata.format !== 'png' || metadata.width !== width || metadata.height !== height || !metadata.hasAlpha) {
    throw new ProviderError('OpenAI mask must be an RGBA PNG matching the source image.', 'input');
  }
  const alpha = await image.ensureAlpha().extractChannel('alpha').raw().toBuffer();
  let editable = 0;
  let protectedPixels = 0;
  for (const value of alpha) {
    if (value < 16) editable += 1;
    if (value > 239) protectedPixels += 1;
  }
  if (!editable || !protectedPixels) throw new ProviderError('OpenAI mask must contain transparent edit pixels and opaque protected pixels.', 'input');
  return { editable, protectedPixels };
}

type ProviderFrame = {
  original: Buffer;
  mask: Buffer;
  width: number;
  height: number;
  content: { left: number; top: number; width: number; height: number };
  size: ProviderOutputSize;
};

export async function prepareProviderFrame(original: Buffer, mask: Buffer, width: number, height: number, requestedSize = selectOutputSize(width, height)): Promise<ProviderFrame> {
  await validateProviderMask(mask, width, height);
  const size = requestedSize;
  const target = outputDimensions(size);
  const scale = Math.min(target.width / width, target.height / height);
  const contentWidth = Math.max(1, Math.round(width * scale));
  const contentHeight = Math.max(1, Math.round(height * scale));
  const left = Math.floor((target.width - contentWidth) / 2);
  const top = Math.floor((target.height - contentHeight) / 2);
  const right = target.width - contentWidth - left;
  const bottom = target.height - contentHeight - top;
  const [framedOriginal, framedMask] = await Promise.all([
    sharp(original).resize(contentWidth, contentHeight, { fit: 'fill' }).extend({ top, bottom, left, right, extendWith: 'copy' }).png().toBuffer(),
    sharp(mask).resize(contentWidth, contentHeight, { fit: 'fill' }).extend({ top, bottom, left, right, background: { r: 255, g: 255, b: 255, alpha: 1 } }).png().toBuffer(),
  ]);
  await validateProviderMask(framedMask, target.width, target.height);
  return { original: framedOriginal, mask: framedMask, width: target.width, height: target.height, content: { left, top, width: contentWidth, height: contentHeight }, size };
}

export async function restoreProviderFrame(image: Buffer, frame: ProviderFrame, width: number, height: number) {
  const metadata = await sharp(image, { failOn: 'error' }).metadata();
  if (metadata.width !== frame.width || metadata.height !== frame.height) throw new ProviderError('OpenAI result dimensions do not match the requested frame.', 'invalid');
  return sharp(image).extract(frame.content).resize(width, height, { fit: 'fill' }).png().toBuffer();
}

export class OpenAIImageEditProvider implements ImageEditProvider {
  name = 'openai' as const;
  constructor(private apiKey = process.env.OPENAI_API_KEY, private model = process.env.OPENAI_IMAGE_MODEL) {}
  async edit(input: ImageEditInput) {
    if (!this.apiKey || !this.model) throw new ProviderError('OpenAI image edit is not configured.', 'auth');
    try {
      const client = new OpenAI({ apiKey: this.apiKey, timeout: 90_000, maxRetries: 0 });
      const supportsGptImage = /^gpt-image-/i.test(this.model);
      const frame = input.improvementsEnabled ? await prepareProviderFrame(input.original, input.mask, input.width, input.height, supportsGptImage ? selectOutputSize(input.width, input.height) : '1024x1024') : null;
      const sourceImage = frame?.original || input.original;
      const sourceMask = frame?.mask || input.mask;
      const size = frame?.size || 'auto';
      const startedAt = Date.now();
      const response = await client.images.edit({
        model: this.model,
        image: await toFile(sourceImage, 'original.png', { type: 'image/png' }),
        mask: await toFile(sourceMask, 'mask.png', { type: 'image/png' }),
        prompt: input.prompt,
        n: 1,
        size,
        ...(supportsGptImage ? { input_fidelity: 'high' as const, quality: 'high' as const, output_format: 'png' as const } : { response_format: 'b64_json' as const }),
      });
      console.info('image_edit_completed', { provider: this.name, model: this.model, size, promptLength: input.prompt.length, durationMs: Date.now() - startedAt });
      const item = response.data?.[0];
      if (item?.b64_json) {
        const image = Buffer.from(item.b64_json, 'base64');
        return { image: frame ? await restoreProviderFrame(image, frame, input.width, input.height) : image, provider: this.name, model: this.model, sizeStrategy: frame?.size || 'auto' };
      }
      if (item?.url) {
        const downloaded = await fetch(item.url, { signal: AbortSignal.timeout(30_000) });
        if (!downloaded.ok) throw new ProviderError('OpenAI result download failed.', 'server', downloaded.status);
        const image = Buffer.from(await downloaded.arrayBuffer());
        return { image: frame ? await restoreProviderFrame(image, frame, input.width, input.height) : image, provider: this.name, model: this.model, sizeStrategy: frame?.size || 'auto' };
      }
      throw new ProviderError('OpenAI returned no image.', 'invalid');
    } catch (error) {
      if (error instanceof ProviderError) throw error;
      const status = typeof error === 'object' && error && 'status' in error ? Number((error as { status?: number }).status) : 0;
      const code = typeof error === 'object' && error && 'code' in error ? String((error as { code?: string }).code || '') : '';
      throw new ProviderError('OpenAI image edit failed.', classifyProviderError(status, error instanceof Error ? error.message : '', code), status);
    }
  }
}

const dataUrl = (buffer: Buffer) => `data:image/png;base64,${buffer.toString('base64')}`;
export class DashScopeImageEditProvider implements ImageEditProvider {
  name = 'dashscope' as const;
  constructor(private model = process.env.DASHSCOPE_IMAGE_EDIT_MODEL || 'wanx2.1-imageedit') {}
  async edit(input: ImageEditInput) {
    try {
      const result = await generateAliyunEditedGardenImage({ baseImage: dataUrl(input.original), maskImage: dataUrl(input.editMask || input.mask), prompt: input.prompt });
      if (!result) throw new ProviderError('DashScope returned no image.', 'invalid');
      return { image: Buffer.from(result, 'base64'), provider: this.name, model: this.model, sizeStrategy: 'source' };
    } catch (error) {
      if (error instanceof ProviderError) throw error;
      const message = error instanceof Error ? error.message : '';
      const status = Number(message.match(/\b(4\d\d|5\d\d)\b/)?.[1] || 0);
      throw new ProviderError('DashScope image edit failed.', classifyProviderError(status, message), status);
    }
  }
}

export function imageProviderStrategy(value = process.env.GARDEN_IMAGE_PROVIDER): ProviderStrategy {
  return value === 'dashscope' ? 'dashscope' : 'openai-primary';
}

export async function runImageEdit(input: ImageEditInput, primary: ImageEditProvider = new OpenAIImageEditProvider(), fallback: ImageEditProvider = new DashScopeImageEditProvider(), strategy: ProviderStrategy = imageProviderStrategy()) {
  if (strategy === 'dashscope') return { output: await fallback.edit(input), usedFallback: false as const };
  try { return { output: await primary.edit(input), usedFallback: false as const }; }
  catch (error) {
    if (!(error instanceof ProviderError) || !error.retryable) throw error;
    return { output: await fallback.edit(input), usedFallback: true as const };
  }
}
