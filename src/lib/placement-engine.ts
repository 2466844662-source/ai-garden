import { enrichPlant } from '@/lib/plants';
import type { DesignConcept, LayoutRole, PlantPlacement, PlantRecommendation } from '@/types';

type MaskSample = {
  x: number;
  y: number;
};

export type PlantingMaskAnalysis = {
  width: number;
  height: number;
  samples: MaskSample[];
  bounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
  };
  areaRatio: number;
};

const roleRank: Record<LayoutRole, number> = {
  background: 0,
  focal: 1,
  main: 2,
  mid: 3,
  edge: 4,
  groundcover: 5,
};

const roleBand: Record<LayoutRole, { y: number; spread: number }> = {
  background: { y: 0.24, spread: 0.08 },
  focal: { y: 0.42, spread: 0.12 },
  main: { y: 0.52, spread: 0.12 },
  mid: { y: 0.58, spread: 0.14 },
  edge: { y: 0.72, spread: 0.1 },
  groundcover: { y: 0.78, spread: 0.08 },
};

const roleRow: Record<LayoutRole, NonNullable<PlantPlacement['row']>> = {
  background: 'back',
  focal: 'middle',
  main: 'middle',
  mid: 'middle',
  edge: 'front',
  groundcover: 'front',
};

const rolePattern: Record<LayoutRole, NonNullable<PlantPlacement['plantingPattern']>> = {
  background: 'group',
  focal: 'single',
  main: 'group',
  mid: 'drift',
  edge: 'edge-line',
  groundcover: 'drift',
};

const rowTarget: Record<NonNullable<PlantPlacement['row']>, { y: number; spread: number }> = {
  back: { y: 0.28, spread: 0.16 },
  middle: { y: 0.52, spread: 0.18 },
  front: { y: 0.78, spread: 0.14 },
};

function clamp(value: number, min = 0, max = 100) {
  return Math.min(max, Math.max(min, value));
}

function distanceSquared(a: MaskSample, b: MaskSample) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

function nearestSample(target: MaskSample, samples: MaskSample[], used: MaskSample[]) {
  let best = samples[0];
  let bestScore = Number.POSITIVE_INFINITY;

  for (const sample of samples) {
    const spacingPenalty = used.reduce((penalty, point) => {
      const distance = Math.sqrt(distanceSquared(sample, point));
      return penalty + (distance < 13 ? (13 - distance) * 12 : 0);
    }, 0);
    const score = distanceSquared(target, sample) + spacingPenalty;
    if (score < bestScore) {
      best = sample;
      bestScore = score;
    }
  }

  return best;
}

function percentile(values: number[], ratio: number) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.max(0, Math.round((sorted.length - 1) * ratio)));
  return sorted[index];
}

function interiorSamples(mask: PlantingMaskAnalysis) {
  const { minX, maxX, minY, maxY } = mask.bounds;
  const width = Math.max(1, maxX - minX);
  const height = Math.max(1, maxY - minY);
  const insetX = width * 0.06;
  const insetY = height * 0.08;
  const samples = mask.samples.filter((sample) =>
    sample.x >= minX + insetX &&
    sample.x <= maxX - insetX &&
    sample.y >= minY + insetY &&
    sample.y <= maxY - insetY
  );
  return samples.length >= 12 ? samples : mask.samples;
}

function samplesForRow(mask: PlantingMaskAnalysis, row: NonNullable<PlantPlacement['row']>) {
  const samples = interiorSamples(mask);
  const yValues = samples.map((sample) => sample.y);
  const bands: Record<NonNullable<PlantPlacement['row']>, [number, number]> = {
    back: [0.08, 0.42],
    middle: [0.32, 0.68],
    front: [0.58, 0.92],
  };
  const [low, high] = bands[row];
  const minY = percentile(yValues, low);
  const maxY = percentile(yValues, high);
  const rowSamples = samples.filter((sample) => sample.y >= minY && sample.y <= maxY);
  return rowSamples.length >= 4 ? rowSamples : samples;
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Unable to read planting mask image.'));
    image.src = src;
  });
}

export async function parsePlantingMask(maskImage: string): Promise<PlantingMaskAnalysis | null> {
  if (!maskImage.startsWith('data:image')) return null;

  const image = await loadImage(maskImage);
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  if (!width || !height) return null;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.drawImage(image, 0, 0, width, height);
  const pixels = ctx.getImageData(0, 0, width, height).data;
  const stride = Math.max(4, Math.floor(Math.min(width, height) / 90));
  const samples: MaskSample[] = [];
  let whitePixels = 0;
  let minX = width;
  let maxX = 0;
  let minY = height;
  let maxY = 0;

  for (let y = 0; y < height; y += stride) {
    for (let x = 0; x < width; x += stride) {
      const index = (y * width + x) * 4;
      const r = pixels[index];
      const g = pixels[index + 1];
      const b = pixels[index + 2];
      const a = pixels[index + 3];
      const isPlantable = a > 80 && r > 180 && g > 180 && b > 180;
      if (!isPlantable) continue;

      whitePixels += stride * stride;
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
      samples.push({
        x: (x / width) * 100,
        y: (y / height) * 100,
      });
    }
  }

  if (samples.length === 0) return null;

  return {
    width,
    height,
    samples,
    bounds: {
      minX: (minX / width) * 100,
      maxX: (maxX / width) * 100,
      minY: (minY / height) * 100,
      maxY: (maxY / height) * 100,
    },
    areaRatio: Math.min(1, whitePixels / (width * height)),
  };
}

function quantityForRole(role: LayoutRole, plantType: string, areaRatio: number) {
  const smallAreaMultiplier = areaRatio < 0.08 ? 0.6 : areaRatio < 0.16 ? 0.8 : 1;
  const base =
    role === 'groundcover' || role === 'edge'
      ? 5
      : plantType === 'flower' || plantType === 'grass' || plantType === 'herb'
        ? 3
        : 1;
  return Math.max(1, Math.round(base * smallAreaMultiplier));
}

function clusterRadiusForPlacement({
  role,
  quantity,
  matureSpreadCm,
  areaRatio,
}: {
  role: LayoutRole;
  quantity: number;
  matureSpreadCm?: [number, number];
  areaRatio: number;
}) {
  const spreadAverage = matureSpreadCm ? (matureSpreadCm[0] + matureSpreadCm[1]) / 2 : 55;
  const spreadScale = clamp(spreadAverage / 95, 0.42, 1.4);
  const quantityScale = role === 'groundcover' || role === 'edge' ? Math.sqrt(quantity) * 0.78 : Math.sqrt(quantity) * 0.56;
  const areaScale = areaRatio < 0.08 ? 0.7 : areaRatio < 0.16 ? 0.85 : 1;
  return Math.round(clamp(5.5 * spreadScale * quantityScale * areaScale, 4, 15));
}

function targetForRole(mask: PlantingMaskAnalysis, role: LayoutRole, index: number, total: number) {
  const { minX, maxX, minY, maxY } = mask.bounds;
  const width = Math.max(1, maxX - minX);
  const height = Math.max(1, maxY - minY);
  const row = roleRow[role];
  const band = rowTarget[row] || roleBand[role] || roleBand.mid;
  const horizontal = total <= 1 ? 0.5 : (index + 1) / (total + 1);
  const alternatingOffset = index % 2 === 0 ? -band.spread : band.spread;

  return {
    x: minX + width * horizontal,
    y: minY + height * clamp(band.y + alternatingOffset * 0.35, 0.08, 0.92),
  };
}

function targetForRow({
  mask,
  row,
  rowIndex,
  rowTotal,
  globalIndex,
}: {
  mask: PlantingMaskAnalysis;
  row: NonNullable<PlantPlacement['row']>;
  rowIndex: number;
  rowTotal: number;
  globalIndex: number;
}) {
  const { minX, maxX, minY, maxY } = mask.bounds;
  const width = Math.max(1, maxX - minX);
  const height = Math.max(1, maxY - minY);
  const band = rowTarget[row];
  const xInset = row === 'front' ? 0.12 : row === 'back' ? 0.18 : 0.1;
  const usableStart = minX + width * xInset;
  const usableEnd = maxX - width * xInset;
  const usableWidth = Math.max(1, usableEnd - usableStart);
  const horizontal = rowTotal <= 1 ? 0.5 : rowIndex / (rowTotal - 1);
  const stagger = globalIndex % 2 === 0 ? -band.spread * 0.22 : band.spread * 0.22;

  return {
    x: usableStart + usableWidth * horizontal,
    y: minY + height * clamp(band.y + stagger, 0.08, 0.92),
  };
}

export function generatePlacementsFromMask({
  mask,
  recommendations,
  selectedConcept,
}: {
  mask: PlantingMaskAnalysis;
  recommendations: PlantRecommendation[];
  selectedConcept?: DesignConcept | null;
}): PlantPlacement[] {
  const selectedIds = new Set(selectedConcept?.plantIds || []);
  const selected = recommendations
    .filter((rec) => selectedIds.size === 0 || selectedIds.has(rec.plant.id))
    .map((rec) => ({ rec, plant: enrichPlant(rec.plant) }))
    .sort((a, b) => roleRank[a.plant.layoutRole] - roleRank[b.plant.layoutRole])
    .slice(0, 6);

  const rowCounts = selected.reduce<Record<NonNullable<PlantPlacement['row']>, number>>((counts, { plant }) => {
    const row = roleRow[plant.layoutRole];
    counts[row] += 1;
    return counts;
  }, { back: 0, middle: 0, front: 0 });
  const rowCursor: Record<NonNullable<PlantPlacement['row']>, number> = { back: 0, middle: 0, front: 0 };

  const used: MaskSample[] = [];
  return selected.map(({ rec, plant }, index) => {
    const row = roleRow[plant.layoutRole];
    const rowIndex = rowCursor[row];
    rowCursor[row] += 1;
    const target = targetForRow({
      mask,
      row,
      rowIndex,
      rowTotal: rowCounts[row],
      globalIndex: index,
    });
    const rowSamples = samplesForRow(mask, row);
    const point = nearestSample(target, rowSamples, used);
    used.push(point);
    const code = String.fromCharCode(65 + index);
    const labelX = clamp(point.x + (point.x > 72 ? -12 : 7), 4, 92);
    const labelY = clamp(point.y + (point.y > 72 ? -10 : 8), 4, 92);

    return {
      code,
      plantId: plant.id,
      label: plant.displayNameZh || plant.chineseName || plant.commonName,
      x: clamp(point.x, 1, 99),
      y: clamp(point.y, 1, 99),
      labelX,
      labelY,
      layer: plant.layoutRole,
      quantity: quantityForRole(plant.layoutRole, plant.type, mask.areaRatio),
      spacingCm: plant.spacingCm,
      matureSpreadCm: plant.matureSpreadCm,
      areaId: 'painted-mask',
      clusterRadius: clusterRadiusForPlacement({
        role: plant.layoutRole,
        quantity: quantityForRole(plant.layoutRole, plant.type, mask.areaRatio),
        matureSpreadCm: plant.matureSpreadCm,
        areaRatio: mask.areaRatio,
      }),
      row,
      plantingPattern: rolePattern[plant.layoutRole],
      reason: `${rec.reason} Mask validated v2: point ${code} is inside the user-painted plantable area and assigned to the ${row} planting row.`,
    };
  });
}

export async function generatePlacementsFromMaskImage({
  maskImage,
  recommendations,
  selectedConcept,
}: {
  maskImage: string;
  recommendations: PlantRecommendation[];
  selectedConcept?: DesignConcept | null;
}) {
  const mask = await parsePlantingMask(maskImage);
  if (!mask) return [];
  return generatePlacementsFromMask({ mask, recommendations, selectedConcept });
}
