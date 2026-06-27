import { describe, expect, it } from 'vitest';
import sharp from 'sharp';
import { checkMaskedChange, normalizeMask, trustedComposite } from './trusted-composite';

describe('trusted composite', () => {
  it('preserves every pixel outside the mask', async () => {
    const original = await sharp({ create: { width: 16, height: 16, channels: 3, background: '#ff0000' } }).png().toBuffer();
    const generated = await sharp({ create: { width: 16, height: 16, channels: 3, background: '#0000ff' } }).png().toBuffer();
    const maskRaw = Buffer.alloc(16 * 16); for (let y = 5; y < 11; y++) for (let x = 5; x < 11; x++) maskRaw[y * 16 + x] = 255;
    const maskImage = await sharp(maskRaw, { raw: { width: 16, height: 16, channels: 1 } }).png().toBuffer();
    const mask = await normalizeMask(maskImage, 16, 16, true);
    const output = await trustedComposite(original, generated, mask.alpha, 16, 16);
    const pixels = await sharp(output).removeAlpha().raw().toBuffer();
    expect([...pixels.subarray(0, 3)]).toEqual([255,0,0]);
    expect([...pixels.subarray((8 * 16 + 8) * 3, (8 * 16 + 8) * 3 + 3)]).toEqual([0,0,255]);
    expect(mask.hardAlpha[0]).toBe(0);
    expect(mask.hardAlpha[8 * 16 + 8]).toBe(255);
    expect(mask.alpha[0]).toBe(0);
    await expect(checkMaskedChange(original, output, mask.hardAlpha, 16, 16)).resolves.toMatchObject({ outsideChangedPixels: 0, passed: true });
  });
});
