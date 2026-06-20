import { enrichPlant, getPlantSeasonalPrompt } from '@/lib/plants';
import type {
  GardenPreviewRequest,
  GardenRenderPlan,
  GardenRenderPlanItem,
  LayoutRole,
  PlantPlacement,
  PlantRecommendation,
} from '@/types';

const fallbackSlots = [
  { x: 24, y: 64, layer: 'edge' as LayoutRole },
  { x: 40, y: 56, layer: 'mid' as LayoutRole },
  { x: 56, y: 49, layer: 'main' as LayoutRole },
  { x: 72, y: 55, layer: 'background' as LayoutRole },
  { x: 35, y: 72, layer: 'groundcover' as LayoutRole },
  { x: 66, y: 70, layer: 'focal' as LayoutRole },
];

function recommendationMap(recommendations: PlantRecommendation[]) {
  return new Map(recommendations.map((rec) => [rec.plant.id, rec]));
}

function layerFallbackQuantity(layer: LayoutRole, plantType: string) {
  if (layer === 'groundcover' || layer === 'edge') return 5;
  if (plantType === 'flower' || plantType === 'grass' || plantType === 'herb') return 3;
  return 1;
}

function itemFromPlacement({
  placement,
  rec,
  index,
  season,
}: {
  placement?: Partial<PlantPlacement>;
  rec: PlantRecommendation;
  index: number;
  season?: GardenPreviewRequest['season'];
}): GardenRenderPlanItem {
  const plant = enrichPlant(rec.plant);
  const slot = fallbackSlots[index % fallbackSlots.length];
  const layer = (placement?.layer || plant.layoutRole || slot.layer) as LayoutRole;

  return {
    code: placement?.code || String.fromCharCode(65 + index),
    plantId: plant.id,
    commonName: plant.commonName,
    chineseName: plant.chineseName,
    scientificName: plant.scientificName,
    quantity: Math.max(1, Math.min(12, Number(placement?.quantity) || layerFallbackQuantity(layer, plant.type))),
    layer,
    x: Number(placement?.x) || slot.x,
    y: Number(placement?.y) || slot.y,
    spacingCm: placement?.spacingCm || plant.spacingCm,
    matureSpreadCm: plant.matureSpreadCm,
    waterNeeds: plant.waterNeeds,
    sunNeeds: plant.sunNeeds,
    colors: plant.color,
    seasonCue: season ? getPlantSeasonalPrompt(plant, season) : undefined,
  };
}

export function buildGardenRenderPlan(brief: GardenPreviewRequest): GardenRenderPlan {
  const recMap = recommendationMap(brief.recommendations);
  const selectedPlantIds = new Set(brief.selectedConcept?.plantIds || []);
  const confirmedPlacements = brief.confirmedPlacements?.length ? brief.confirmedPlacements : null;
  const sourcePlacements = confirmedPlacements || brief.gardenAnalysis?.placements || [];
  const placementItems = sourcePlacements
    .filter((placement) => recMap.has(placement.plantId))
    .map((placement, index) =>
      itemFromPlacement({
        placement,
        rec: recMap.get(placement.plantId)!,
        index,
        season: brief.season,
      })
    );

  const fallbackItems = brief.recommendations
    .filter((rec) => selectedPlantIds.size === 0 || selectedPlantIds.has(rec.plant.id))
    .slice(0, 8)
    .map((rec, index) => itemFromPlacement({ rec, index, season: brief.season }));

  const items = (placementItems.length ? placementItems : fallbackItems).slice(0, 8);
  const allowedPlantIds = items.map((item) => item.plantId);

  return {
    items,
    allowedPlantIds,
    maskRequired: true,
    constraints: [
      'Use only plants listed in this render plan.',
      'Follow each code position, quantity, layer, spacing, and mature spread.',
      'Preserve all house, path, fence, steps, doors, windows, shadows, and camera perspective.',
      'Edit only the user-painted lawn, bare soil, or planting bed mask area.',
      'The output is an installed-after-planting reference photo, not a fantasy garden.',
    ],
  };
}

export function renderPlanPromptLines(plan: GardenRenderPlan) {
  return plan.items.map((item) => {
    const layerLabel = item.layer;
    const position = `position ${item.x}% from left and ${item.y}% from top of planting area`;
    const season = item.seasonCue ? ` Seasonal cue: ${item.seasonCue}` : '';
    return `${item.code}: ${item.quantity}x ${item.commonName} (${item.scientificName}), layer ${layerLabel}, ${position}, spacing ${item.spacingCm[0]}-${item.spacingCm[1]} cm, mature spread ${item.matureSpreadCm[0]}-${item.matureSpreadCm[1]} cm, ${item.waterNeeds} water, ${item.sunNeeds} sun, colors ${item.colors.join('/')}.${season}`;
  });
}
