import { buildGardenDesignBoard } from '@/lib/board';
import { getClimateZoneLabel } from '@/lib/plants';
import type {
  GardenAnalysis,
  GardenAnalysisRequest,
  LayoutRole,
  PlantPlacement,
  PlantRecommendation,
} from '@/types';

const ZHIPU_CHAT_URL = 'https://open.bigmodel.cn/api/paas/v4/chat/completions';
const ZHIPU_IMAGE_URL = 'https://open.bigmodel.cn/api/paas/v4/images/generations';
const API_KEY = process.env.ZHIPU_API_KEY;
const VISION_MODEL = process.env.ZHIPU_VISION_MODEL || 'glm-4v-plus-0111';
const TEXT_MODEL = process.env.ZHIPU_TEXT_MODEL || 'glm-4-flash-250414';
const IMAGE_MODEL = process.env.ZHIPU_IMAGE_MODEL || 'cogView-4-250304';

type RawPlacement = Partial<Omit<PlantPlacement, 'spacingCm' | 'layer'>> & {
  spacingCm?: number[];
  layer?: LayoutRole | string;
};

type RawAnalysis = Partial<Omit<GardenAnalysis, 'placements'>> & {
  placements?: RawPlacement[];
};

export function isZhipuConfigured(): boolean {
  return Boolean(API_KEY && API_KEY !== 'your_zhipu_api_key_here');
}

function clampPercent(value: unknown, fallback: number) {
  const numberValue = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numberValue)) return fallback;
  return Math.min(92, Math.max(8, Math.round(numberValue)));
}

function normalizeLayer(value: unknown): LayoutRole {
  const allowed: LayoutRole[] = ['background', 'main', 'mid', 'groundcover', 'edge', 'focal'];
  return allowed.includes(value as LayoutRole) ? (value as LayoutRole) : 'mid';
}

function rowForLayer(layer: LayoutRole): NonNullable<PlantPlacement['row']> {
  if (layer === 'background') return 'back';
  if (layer === 'edge' || layer === 'groundcover') return 'front';
  return 'middle';
}

function patternForLayer(layer: LayoutRole): NonNullable<PlantPlacement['plantingPattern']> {
  if (layer === 'focal') return 'single';
  if (layer === 'edge') return 'edge-line';
  if (layer === 'groundcover' || layer === 'mid') return 'drift';
  return 'group';
}

function getRecommendationMap(recommendations: PlantRecommendation[]) {
  return new Map(recommendations.map((rec) => [rec.plant.id, rec]));
}

function normalizePlacements(raw: RawPlacement[] | undefined, recommendations: PlantRecommendation[]): PlantPlacement[] {
  const recommendationMap = getRecommendationMap(recommendations);
  const fallback = buildFallbackAnalysis({ recommendations } as GardenAnalysisRequest).placements;
  if (!raw?.length) return fallback;

  const normalized: PlantPlacement[] = [];
  raw.forEach((placement, index) => {
      const candidate = placement.plantId ? recommendationMap.get(placement.plantId) : undefined;
      const fallbackPlacement = fallback[index % fallback.length];
      const fallbackRec = fallbackPlacement ? recommendationMap.get(fallbackPlacement.plantId) : recommendations[index % recommendations.length];
      const rec = candidate || fallbackRec;
      if (!rec) return;
      const spacing = Array.isArray(placement.spacingCm) && placement.spacingCm.length >= 2
        ? [Number(placement.spacingCm[0]) || 35, Number(placement.spacingCm[1]) || 45]
        : rec.plant.spacingCm || fallbackPlacement?.spacingCm || [35, 45];

      const layer = normalizeLayer(placement.layer || rec.plant.layoutRole);
      const quantity = Math.max(1, Math.min(12, Math.round(Number(placement.quantity) || 1)));
      normalized.push({
        code: placement.code || fallbackPlacement?.code || String.fromCharCode(65 + index),
        plantId: rec.plant.id,
        label: placement.label || rec.plant.chineseName || rec.plant.commonName,
        x: clampPercent(placement.x, fallbackPlacement?.x ?? 50),
        y: clampPercent(placement.y, fallbackPlacement?.y ?? 50),
        labelX: clampPercent(placement.labelX, placement.x ?? fallbackPlacement?.labelX ?? 50),
        labelY: clampPercent(placement.labelY, placement.y ?? fallbackPlacement?.labelY ?? 45),
        layer,
        quantity,
        spacingCm: [spacing[0], spacing[1]] as [number, number],
        matureSpreadCm: rec.plant.matureSpreadCm,
        clusterRadius: Math.max(4, Math.min(14, Math.round(Math.sqrt(quantity) * 5))),
        row: rowForLayer(layer),
        plantingPattern: patternForLayer(layer),
        reason: placement.reason || fallbackPlacement?.reason || rec.reason,
      });
    });

  return normalized.slice(0, 8);
}

function extractJson(text: string): RawAnalysis | null {
  try {
    return JSON.parse(text) as RawAnalysis;
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]) as RawAnalysis;
    } catch {
      return null;
    }
  }
}

export function buildFallbackAnalysis(brief: GardenAnalysisRequest): GardenAnalysis {
  const climate = brief.climateData;
  const recommendations = brief.recommendations.slice(0, 8);
  const board = climate
    ? buildGardenDesignBoard({
        recommendations,
        selectedConcept: brief.selectedConcept,
        climateData: climate,
        preferences: brief.preferences,
      })
    : null;
  const recommendationMap = getRecommendationMap(recommendations);
  const placements: PlantPlacement[] = (board?.placements || []).map((placement) => {
    const rec = recommendationMap.get(placement.plantId);
    return {
      code: placement.code,
      plantId: placement.plantId,
      label: rec?.plant.chineseName || rec?.plant.commonName || placement.code,
      x: placement.x,
      y: placement.y,
      labelX: placement.labelX,
      labelY: placement.labelY,
      layer: placement.role,
      quantity: placement.role === 'groundcover' || placement.role === 'edge' ? 5 : 1,
      spacingCm: placement.spacingCm,
      matureSpreadCm: placement.matureSpreadCm,
      clusterRadius: placement.role === 'groundcover' || placement.role === 'edge' ? 10 : 6,
      row: rowForLayer(placement.role),
      plantingPattern: patternForLayer(placement.role),
      reason: rec?.reason || 'Placed by local climate and layer rules.',
    };
  });

  const zone = climate ? getClimateZoneLabel(climate) : 'the local climate';
  return {
    provider: 'local',
    configured: false,
    sceneSummary: brief.sceneAnalysis?.designNotes || '以用户上传的花园照片和偏好作为空间设计基础，优先分析路径、围栏、种植区和日照。',
    designStrategy: `根据 ${zone} 选择适合的植物：后排建立结构，中层增加季节色彩，路径边缘使用低矮植物保持通行清晰。`,
    placements,
    plantingSteps: [
      { title: '整理种植区', description: '先清理杂草和不需要的植物，保留健康成熟植物，并在种植前改善排水和土壤。' },
      { title: '先种结构植物', description: '优先确定小乔木和灌木位置，再安排中层花草，让整体层次更稳定。' },
      { title: '补齐边缘和覆盖', description: '最后加入地被、覆盖物和滴灌调整，让路径边缘更整洁，也减少后期维护。' },
    ],
    careSchedule: [
      { period: '前 30 天', tasks: ['种植后深浇定根。', '每周检查 2 次土壤湿度。', '补回被冲散的覆盖物。'] },
      { period: '季节维护', tasks: ['花后轻剪。', '补充覆盖物。', '植物成活后逐步减少浇水频率。'] },
    ],
    warnings: ['购买植物前再次确认成熟冠幅和最终间距。'],
    generatedAt: new Date().toISOString(),
  };
}

function buildAnalysisPrompt(brief: GardenAnalysisRequest) {
  const climate = brief.climateData
    ? `${brief.climateData.zoneLabel} ${brief.climateData.zone}, ${Math.round(brief.climateData.avgTemp)}F, humidity ${brief.climateData.humidity}%, weather ${brief.climateData.weather}`
    : 'unknown climate';
  const location = brief.location
    ? `${brief.location.cityName}, ZIP ${brief.location.zipCode}, lat ${brief.location.coordinates.lat}, lon ${brief.location.coordinates.lon}`
    : 'unknown location';
  const candidates = brief.recommendations.slice(0, 8).map((rec) => ({
    id: rec.plant.id,
    name: rec.plant.commonName,
    chineseName: rec.plant.chineseName,
    type: rec.plant.type,
    waterNeeds: rec.plant.waterNeeds,
    sunNeeds: rec.plant.sunNeeds,
    height: rec.plant.height,
    spacingCm: rec.plant.spacingCm,
    role: rec.plant.layoutRole,
  }));

  return [
    'You are a practical residential garden designer. Return JSON only, no markdown.',
    'Write all human-readable JSON strings in Simplified Chinese.',
    'Do not identify individual existing plants. Focus on garden space, hardscape, sun exposure, planting zones, and where new plants should go.',
    'Use only plantId values from the candidate plant list for placements.',
    'Coordinates must be percentages from 0 to 100 for a top-down planting map: house/back at the top, path/front at the bottom.',
    'Keep homepage images clean; labels and explanations are only for later planting instructions.',
    `Location: ${location}. Climate: ${climate}.`,
    `User preferences: ${JSON.stringify(brief.preferences || {})}.`,
    brief.identifiedPlants.some((plant) => plant.selected)
      ? `Optional user-selected existing plants to preserve: ${JSON.stringify(brief.identifiedPlants.filter((plant) => plant.selected))}.`
      : 'No plant identification was requested for this design pass.',
    `Previous scene notes: ${JSON.stringify(brief.sceneAnalysis || {})}.`,
    `Candidate plants: ${JSON.stringify(candidates)}.`,
    'Return this exact shape: {"sceneSummary":"string","designStrategy":"string","placements":[{"code":"A","plantId":"candidate-id","label":"short label","x":50,"y":50,"labelX":50,"labelY":45,"layer":"background|main|mid|groundcover|edge|focal","quantity":3,"spacingCm":[35,45],"reason":"short Chinese reason"}],"plantingSteps":[{"title":"string","description":"string"}],"careSchedule":[{"period":"string","tasks":["string"]}],"warnings":["string"]}.',
  ].join('\n');
}

export async function analyzeGardenWithZhipu(brief: GardenAnalysisRequest): Promise<GardenAnalysis> {
  const fallback = buildFallbackAnalysis(brief);
  if (!isZhipuConfigured()) return fallback;

  try {
    const prompt = buildAnalysisPrompt(brief);
    const hasImage = Boolean(brief.photoPreview?.startsWith('data:image'));
    const content: string | Array<Record<string, unknown>> = hasImage
      ? [
          { type: 'text', text: prompt },
          { type: 'image_url', image_url: { url: brief.photoPreview } },
        ]
      : prompt;

    const response = await fetch(ZHIPU_CHAT_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: hasImage ? VISION_MODEL : TEXT_MODEL,
        messages: [{ role: 'user', content }],
        temperature: 0.35,
        response_format: { type: 'json_object' },
      }),
    });

    if (!response.ok) throw new Error(`Zhipu analysis failed: ${response.status}`);
    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content;
    const parsed = typeof text === 'string' ? extractJson(text) : text;
    if (!parsed) throw new Error('Zhipu analysis returned invalid JSON.');

    return {
      provider: 'zhipu',
      configured: true,
      sceneSummary: parsed.sceneSummary || fallback.sceneSummary,
      designStrategy: parsed.designStrategy || fallback.designStrategy,
      placements: normalizePlacements(parsed.placements, brief.recommendations),
      plantingSteps: Array.isArray(parsed.plantingSteps) && parsed.plantingSteps.length ? parsed.plantingSteps : fallback.plantingSteps,
      careSchedule: Array.isArray(parsed.careSchedule) && parsed.careSchedule.length ? parsed.careSchedule : fallback.careSchedule,
      warnings: Array.isArray(parsed.warnings) ? parsed.warnings : fallback.warnings,
      generatedAt: new Date().toISOString(),
    };
  } catch (error) {
    console.error('Zhipu garden analysis error:', error);
    return fallback;
  }
}

export async function generateZhipuGardenImage(prompt: string): Promise<string | null> {
  if (!isZhipuConfigured()) return null;

  try {
    const response = await fetch(ZHIPU_IMAGE_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: IMAGE_MODEL,
        prompt,
        size: '1024x768',
      }),
    });

    if (!response.ok) throw new Error(`Zhipu image generation failed: ${response.status}`);
    const data = await response.json();
    const imageUrl = data?.data?.[0]?.url;
    if (!imageUrl) return null;

    const imageResponse = await fetch(imageUrl);
    if (!imageResponse.ok) return null;
    const arrayBuffer = await imageResponse.arrayBuffer();
    return Buffer.from(arrayBuffer).toString('base64');
  } catch (error) {
    console.error('Zhipu image generation error:', error);
    return null;
  }
}
