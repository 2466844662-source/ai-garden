import { describe, expect, it, vi } from 'vitest';
import { ProviderError, runImageEdit, type ImageEditProvider } from './providers';

const input = { original: Buffer.from('a'), mask: Buffer.from('b'), prompt: 'p', width: 1, height: 1 };
const output = { image: Buffer.from('c'), provider: 'dashscope' as const, model: 'test' };
describe('provider orchestration', () => {
  it.each(['timeout','rate_limit','server'] as const)('falls back once on %s', async (category) => {
    const primary = { name: 'openai', edit: vi.fn().mockRejectedValue(new ProviderError('x', category)) } as unknown as ImageEditProvider;
    const fallback = { name: 'dashscope', edit: vi.fn().mockResolvedValue(output) } as unknown as ImageEditProvider;
    const result = await runImageEdit(input, primary, fallback);
    expect(result.usedFallback).toBe(true); expect(fallback.edit).toHaveBeenCalledOnce();
  });
  it.each(['input','auth','content','invalid'] as const)('does not fall back on %s', async (category) => {
    const primary = { name: 'openai', edit: vi.fn().mockRejectedValue(new ProviderError('x', category)) } as unknown as ImageEditProvider;
    const fallback = { name: 'dashscope', edit: vi.fn() } as unknown as ImageEditProvider;
    await expect(runImageEdit(input, primary, fallback)).rejects.toThrow(); expect(fallback.edit).not.toHaveBeenCalled();
  });
});
