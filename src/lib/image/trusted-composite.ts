import sharp from 'sharp';
import { ApiException } from '@/lib/api/errors';

const MAX_BYTES = 10 * 1024 * 1024;
export async function inspectImage(buffer: Buffer, expected?: { width?: number; height?: number }) {
  if (!buffer.length || buffer.length > MAX_BYTES) throw new ApiException(422, 'INVALID_IMAGE', 'Image content is invalid.');
  let metadata: sharp.Metadata;
  try { metadata = await sharp(buffer, { failOn: 'error', limitInputPixels: 4096 * 4096 }).metadata(); }
  catch { throw new ApiException(422, 'INVALID_IMAGE', 'Image content cannot be decoded.'); }
  if (!metadata.width || !metadata.height || metadata.width > 4096 || metadata.height > 4096) throw new ApiException(422, 'INVALID_IMAGE_DIMENSIONS', 'Image dimensions are invalid.');
  if (expected?.width && (metadata.width !== expected.width || metadata.height !== expected.height)) throw new ApiException(422, 'IMAGE_DIMENSION_MISMATCH', 'Image dimensions do not match.');
  return { width: metadata.width, height: metadata.height, format: metadata.format };
}

export async function normalizeOriginal(buffer: Buffer) {
  const metadata = await inspectImage(buffer);
  const image = await sharp(buffer).rotate().resize({ width: 2048, height: 2048, fit: 'inside', withoutEnlargement: true }).png().toBuffer({ resolveWithObject: true });
  return { buffer: image.data, width: image.info.width, height: image.info.height, source: metadata };
}

export async function normalizeMask(buffer: Buffer, width: number, height: number, improvementsEnabled = false) {
  await inspectImage(buffer);
  const hardAlpha = await sharp(buffer).resize(width, height, { fit: 'fill' }).greyscale().threshold(8).raw().toBuffer();
  const editablePixels = hardAlpha.reduce((count, value) => count + (value > 0 ? 1 : 0), 0);
  if (!editablePixels) throw new ApiException(422, 'EMPTY_PLANTING_MASK', 'The planting area is empty.');
  if (!improvementsEnabled) {
    const alpha = await sharp(hardAlpha, { raw: { width, height, channels: 1 } }).blur(0.8).raw().toBuffer();
    const rgba = Buffer.allocUnsafe(width * height * 4);
    for (let index = 0; index < width * height; index += 1) {
      const offset = index * 4; rgba[offset] = 255; rgba[offset + 1] = 255; rgba[offset + 2] = 255; rgba[offset + 3] = 255 - alpha[index];
    }
    return {
      alpha,
      hardAlpha,
      providerMask: await sharp(rgba, { raw: { width, height, channels: 4 } }).png().toBuffer(),
      editMask: await sharp(alpha, { raw: { width, height, channels: 1 } }).png().toBuffer(),
      feather: 0.8,
      areaRatio: editablePixels / (width * height),
    };
  }
  const feather = Math.max(2, Math.min(8, Math.round(Math.max(width, height) * 0.003)));
  const blurred = await sharp(hardAlpha, { raw: { width, height, channels: 1 } }).blur(feather).raw().toBuffer();
  const alpha = Buffer.allocUnsafe(hardAlpha.length);
  for (let index = 0; index < hardAlpha.length; index += 1) {
    if (!hardAlpha[index]) { alpha[index] = 0; continue; }
    const x = index % width;
    const y = Math.floor(index / width);
    const inset = x >= feather && x < width - feather && y >= feather && y < height - feather;
    const core = inset &&
      hardAlpha[index - feather] > 0 && hardAlpha[index + feather] > 0 &&
      hardAlpha[index - feather * width] > 0 && hardAlpha[index + feather * width] > 0;
    alpha[index] = core ? 255 : Math.min(hardAlpha[index], blurred[index]);
  }
  const rgba = Buffer.allocUnsafe(width * height * 4);
  for (let index = 0; index < width * height; index += 1) {
    const offset = index * 4; rgba[offset] = 255; rgba[offset + 1] = 255; rgba[offset + 2] = 255; rgba[offset + 3] = 255 - hardAlpha[index];
  }
  const transparent = await sharp(rgba, { raw: { width, height, channels: 4 } }).png().toBuffer();
  const editMask = await sharp(hardAlpha, { raw: { width, height, channels: 1 } }).png().toBuffer();
  return { alpha, hardAlpha, providerMask: transparent, editMask, feather, areaRatio: editablePixels / (width * height) };
}

export async function trustedComposite(original: Buffer, generated: Buffer, alpha: Buffer, width: number, height: number) {
  await inspectImage(generated);
  const [source, candidate] = await Promise.all([
    sharp(original).resize(width, height, { fit: 'fill' }).removeAlpha().raw().toBuffer(),
    sharp(generated).resize(width, height, { fit: 'fill' }).removeAlpha().raw().toBuffer(),
  ]);
  const pixels = Buffer.allocUnsafe(width * height * 3);
  for (let index = 0; index < width * height; index += 1) {
    const opacity = alpha[index] / 255;
    for (let channel = 0; channel < 3; channel += 1) {
      const offset = index * 3 + channel;
      pixels[offset] = Math.round(source[offset] * (1 - opacity) + candidate[offset] * opacity);
    }
  }
  const output = await sharp(pixels, { raw: { width, height, channels: 3 } }).png({ compressionLevel: 9 }).toBuffer();
  await inspectImage(output, { width, height });
  return output;
}

export async function checkMaskedChange(original: Buffer, output: Buffer, hardAlpha: Buffer, width: number, height: number) {
  const [source, result] = await Promise.all([
    sharp(original).resize(width, height, { fit: 'fill' }).removeAlpha().raw().toBuffer(),
    sharp(output).resize(width, height, { fit: 'fill' }).removeAlpha().raw().toBuffer(),
  ]);
  let editablePixels = 0;
  let changedPixels = 0;
  let outsideChangedPixels = 0;
  for (let index = 0; index < width * height; index += 1) {
    const offset = index * 3;
    const delta = Math.max(
      Math.abs(source[offset] - result[offset]),
      Math.abs(source[offset + 1] - result[offset + 1]),
      Math.abs(source[offset + 2] - result[offset + 2])
    );
    if (hardAlpha[index]) {
      editablePixels += 1;
      if (delta >= 8) changedPixels += 1;
    } else if (delta !== 0) {
      outsideChangedPixels += 1;
    }
  }
  const changedRate = editablePixels ? changedPixels / editablePixels : 0;
  return { changedRate, outsideChangedPixels, passed: changedRate >= 0.01 && outsideChangedPixels === 0 };
}
