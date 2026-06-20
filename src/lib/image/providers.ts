import OpenAI, { toFile } from 'openai';
import { generateAliyunEditedGardenImage } from '@/lib/aliyun-image';

export type ProviderName = 'openai' | 'dashscope';
export type ImageEditInput = { original: Buffer; mask: Buffer; editMask?: Buffer; prompt: string; width: number; height: number };
export type ImageEditOutput = { image: Buffer; provider: ProviderName; model: string };

export class ProviderError extends Error {
  constructor(message: string, public category: 'timeout'|'rate_limit'|'server'|'input'|'auth'|'content'|'invalid', public status?: number) { super(message); }
  get retryable() { return this.category === 'timeout' || this.category === 'rate_limit' || this.category === 'server'; }
}

export interface ImageEditProvider { name: ProviderName; edit(input: ImageEditInput): Promise<ImageEditOutput> }

function classify(status: number, message = '') {
  if (status === 408 || /timeout/i.test(message)) return 'timeout';
  if (status === 429) return 'rate_limit';
  if (status >= 500) return 'server';
  if (status === 401 || status === 403) return 'auth';
  if (/content|safety|moderation|policy/i.test(message)) return 'content';
  return 'input';
}

export class OpenAIImageEditProvider implements ImageEditProvider {
  name = 'openai' as const;
  constructor(private apiKey = process.env.OPENAI_API_KEY, private model = process.env.OPENAI_IMAGE_MODEL) {}
  async edit(input: ImageEditInput) {
    if (!this.apiKey || !this.model) throw new ProviderError('OpenAI image edit is not configured.', 'auth');
    try {
      const client = new OpenAI({ apiKey: this.apiKey, timeout: 90_000, maxRetries: 0 });
      const response = await client.images.edit({
        model: this.model,
        image: await toFile(input.original, 'original.png', { type: 'image/png' }),
        mask: await toFile(input.mask, 'mask.png', { type: 'image/png' }),
        prompt: input.prompt,
        size: 'auto',
      });
      const item = response.data?.[0];
      if (item?.b64_json) return { image: Buffer.from(item.b64_json, 'base64'), provider: this.name, model: this.model };
      if (item?.url) {
        const downloaded = await fetch(item.url, { signal: AbortSignal.timeout(30_000) });
        if (!downloaded.ok) throw new ProviderError('OpenAI result download failed.', 'server', downloaded.status);
        return { image: Buffer.from(await downloaded.arrayBuffer()), provider: this.name, model: this.model };
      }
      throw new ProviderError('OpenAI returned no image.', 'invalid');
    } catch (error) {
      if (error instanceof ProviderError) throw error;
      const status = typeof error === 'object' && error && 'status' in error ? Number((error as { status?: number }).status) : 0;
      throw new ProviderError('OpenAI image edit failed.', classify(status, error instanceof Error ? error.message : ''), status);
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
      return { image: Buffer.from(result, 'base64'), provider: this.name, model: this.model };
    } catch (error) {
      if (error instanceof ProviderError) throw error;
      const message = error instanceof Error ? error.message : '';
      const status = Number(message.match(/\b(4\d\d|5\d\d)\b/)?.[1] || 0);
      throw new ProviderError('DashScope image edit failed.', classify(status, message), status);
    }
  }
}

export async function runImageEdit(input: ImageEditInput, primary: ImageEditProvider = new OpenAIImageEditProvider(), fallback: ImageEditProvider = new DashScopeImageEditProvider()) {
  try { return { output: await primary.edit(input), usedFallback: false as const }; }
  catch (error) {
    if (!(error instanceof ProviderError) || !error.retryable) throw error;
    return { output: await fallback.edit(input), usedFallback: true as const };
  }
}
