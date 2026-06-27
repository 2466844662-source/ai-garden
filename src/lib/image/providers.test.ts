import { describe, expect, it, vi } from 'vitest';
import sharp from 'sharp';
import { imageProviderStrategy, prepareProviderFrame, ProviderError, restoreProviderFrame, runImageEdit, selectOutputSize, validateProviderMask, type ImageEditProvider } from './providers';

async function sourceAndMask(width: number, height: number) {
  const original = await sharp({ create: { width, height, channels: 3, background: '#668844' } }).png().toBuffer();
  const rgba = Buffer.alloc(width * height * 4, 255);
  for (let y = Math.floor(height / 4); y < Math.floor(height * 0.75); y += 1) {
    for (let x = Math.floor(width / 4); x < Math.floor(width * 0.75); x += 1) rgba[(y * width + x) * 4 + 3] = 0;
  }
  const mask = await sharp(rgba, { raw: { width, height, channels: 4 } }).png().toBuffer();
  return { original, mask };
}

describe('OpenAI provider framing', () => {
  it('selects the supported output orientation', () => {
    expect(selectOutputSize(1600, 900)).toBe('1536x1024');
    expect(selectOutputSize(900, 1600)).toBe('1024x1536');
    expect(selectOutputSize(1000, 1000)).toBe('1024x1024');
  });

  it('validates mask semantics and restores the source dimensions', async () => {
    const { original, mask } = await sourceAndMask(320, 180);
    await expect(validateProviderMask(mask, 320, 180)).resolves.toMatchObject({ editable: expect.any(Number), protectedPixels: expect.any(Number) });
    const frame = await prepareProviderFrame(original, mask, 320, 180);
    expect([frame.width, frame.height]).toEqual([1536, 1024]);
    const restored = await restoreProviderFrame(frame.original, frame, 320, 180);
    await expect(sharp(restored).metadata()).resolves.toMatchObject({ width: 320, height: 180 });
  });
});

describe('provider orchestration', () => {
  const input = { original: Buffer.from('a'), mask: Buffer.from('b'), prompt: 'p', width: 1, height: 1 };
  const output = { image: Buffer.from('c'), provider: 'dashscope' as const, model: 'test', sizeStrategy: 'source' };

  it.each(['timeout','rate_limit','server'] as const)('falls back once on %s', async (category) => {
    const primary = { name: 'openai', edit: vi.fn().mockRejectedValue(new ProviderError('x', category)) } as unknown as ImageEditProvider;
    const fallback = { name: 'dashscope', edit: vi.fn().mockResolvedValue(output) } as unknown as ImageEditProvider;
    const result = await runImageEdit(input, primary, fallback);
    expect(result.usedFallback).toBe(true);
    expect(fallback.edit).toHaveBeenCalledOnce();
  });

  it.each(['input','auth','content','invalid'] as const)('does not fall back on %s', async (category) => {
    const primary = { name: 'openai', edit: vi.fn().mockRejectedValue(new ProviderError('x', category)) } as unknown as ImageEditProvider;
    const fallback = { name: 'dashscope', edit: vi.fn() } as unknown as ImageEditProvider;
    await expect(runImageEdit(input, primary, fallback)).rejects.toThrow();
    expect(fallback.edit).not.toHaveBeenCalled();
  });

  it('can force DashScope during image quality validation', async () => {
    const primary = { name: 'openai', edit: vi.fn() } as unknown as ImageEditProvider;
    const fallback = { name: 'dashscope', edit: vi.fn().mockResolvedValue(output) } as unknown as ImageEditProvider;
    const result = await runImageEdit(input, primary, fallback, 'dashscope');
    expect(result.output.provider).toBe('dashscope');
    expect(result.usedFallback).toBe(false);
    expect(primary.edit).not.toHaveBeenCalled();
    expect(fallback.edit).toHaveBeenCalledOnce();
  });

  it('defaults invalid provider strategy values to the production primary chain', () => {
    expect(imageProviderStrategy('dashscope')).toBe('dashscope');
    expect(imageProviderStrategy('anything-else')).toBe('openai-primary');
  });
});
