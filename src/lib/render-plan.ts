import { enrichPlant, getPlantSeasonalPrompt } from '@/lib/plants';
import type {
  GardenPreviewRequest,
  GardenRenderPlan,
  GardenRenderPlanItem,
  LayoutIntent,
  LayoutRole,
  PerspectiveCalibration,
  PlanPoint,
  PhotoPerspective,
  PlantPlacement,
  PlantRecommendation,
  PlantType,
  VisualScale,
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

const layerRow: Record<LayoutRole, NonNullable<GardenRenderPlanItem['row']>> = {
  background: 'back',
  focal: 'middle',
  main: 'middle',
  mid: 'middle',
  edge: 'front',
  groundcover: 'front',
};

const layerPattern: Record<LayoutRole, NonNullable<GardenRenderPlanItem['plantingPattern']>> = {
  background: 'group',
  focal: 'single',
  main: 'group',
  mid: 'drift',
  edge: 'edge-line',
  groundcover: 'drift',
};

export function deriveVisualScale(matureSpreadCm: [number, number], plantType?: PlantType): VisualScale {
  const spread = (matureSpreadCm[0] + matureSpreadCm[1]) / 2;
  if (plantType === 'tree' || spread > 240) return 'tree-scale';
  if (spread > 120) return 'large';
  if (spread > 60) return 'medium';
  if (spread >= 30) return 'compact';
  return 'small';
}

function coordinate(value: number | undefined, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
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
    x: coordinate(placement?.x, slot.x),
    y: coordinate(placement?.y, slot.y),
    spacingCm: placement?.spacingCm || plant.spacingCm,
    matureSpreadCm: plant.matureSpreadCm,
    waterNeeds: plant.waterNeeds,
    sunNeeds: plant.sunNeeds,
    colors: plant.color,
    seasonCue: season ? getPlantSeasonalPrompt(plant, season) : undefined,
    row: placement?.row || layerRow[layer],
    plantingPattern: placement?.plantingPattern || layerPattern[layer],
    visualScale: deriveVisualScale(plant.matureSpreadCm, plant.type),
    clusterRadius: placement?.clusterRadius,
    groundX: placement?.groundX,
    groundY: placement?.groundY,
    layoutIntent: placement?.layoutIntent,
    photoPerspective: placement?.photoPerspective,
  };
}

function photoPerspectiveForCalibration(calibration?: PerspectiveCalibration | null): PhotoPerspective {
  if (!calibration || calibration.points.length !== 4) return 'front';
  if (calibration.photoPerspective) return calibration.photoPerspective;
  const [backLeft, backRight, frontRight, frontLeft] = calibration.points;
  const far = { x: (backLeft.x + backRight.x) / 2, y: (backLeft.y + backRight.y) / 2 };
  const near = { x: (frontLeft.x + frontRight.x) / 2, y: (frontLeft.y + frontRight.y) / 2 };
  const dx = far.x - near.x;
  const dy = far.y - near.y;
  if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy) * 0.28) return 'front';
  if (Math.abs(dx) > Math.abs(dy) * 1.1) return 'steep-side';
  return dx < 0 ? 'left-oblique' : 'right-oblique';
}

function layoutIntentFromItems(items: GardenRenderPlanItem[], photoPerspective: PhotoPerspective): LayoutIntent {
  const explicit = items.find((item) => item.layoutIntent)?.layoutIntent;
  if (explicit) return explicit;
  if (photoPerspective === 'front') return items.length >= 4 ? 's-curve-drift' : 'border-rhythm';
  if (photoPerspective === 'steep-side') return 'corner-anchor';
  return 'diagonal-layered';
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
  const photoPerspective = photoPerspectiveForCalibration(brief.perspectiveCalibration);
  const layoutIntent = layoutIntentFromItems(items, photoPerspective);
  const calibrationPoints = brief.perspectiveCalibration?.points;
  const perspective = calibrationPoints?.length === 4 ? {
    photoPerspective,
    layoutIntent,
    nearEdge: [calibrationPoints[3], calibrationPoints[2]] as [PlanPoint, PlanPoint],
    farEdge: [calibrationPoints[0], calibrationPoints[1]] as [PlanPoint, PlanPoint],
  } : undefined;

  return {
    items,
    allowedPlantIds,
    maskRequired: true,
    perspective,
    constraints: [
      'Use only plants listed in this render plan.',
      'Follow each code position, quantity, layer, spacing, and mature spread.',
      'Preserve all house, path, fence, steps, doors, windows, shadows, and camera perspective.',
      'Edit only the user-painted lawn, bare soil, or planting bed mask area.',
      'The output is an installed-after-planting reference photo, not a fantasy garden.',
    ],
  };
}

export function coordToSpatialLanguage(x: number, y: number) {
  const safeX = Math.min(100, Math.max(0, x));
  const safeY = Math.min(100, Math.max(0, y));
  const horizontal = safeX < 33 ? 'left' : safeX <= 66 ? 'center' : 'right';
  const depth = safeY < 33 ? 'back' : safeY <= 66 ? 'middle' : 'front';
  return `${depth}-${horizontal} of the full source image`;
}

const patternDescription: Record<NonNullable<GardenRenderPlanItem['plantingPattern']>, string> = {
  single: 'one distinct specimen',
  group: 'a natural clustered group',
  drift: 'an informal connected drift',
  'edge-line': 'a loose line following the bed edge',
};

export function renderPlanPromptLines(plan: GardenRenderPlan) {
  return plan.items.map((item) => {
    const row = item.row || layerRow[item.layer];
    const pattern = item.plantingPattern || layerPattern[item.layer];
    const scale = item.visualScale || deriveVisualScale(item.matureSpreadCm);
    const position = `${coordToSpatialLanguage(item.x, item.y)}, anchored at (${Math.round(item.x)}%, ${Math.round(item.y)}%) of the full image`;
    const ground = typeof item.groundX === 'number' && typeof item.groundY === 'number'
      ? ` Ground-plane position (${Math.round(item.groundX)}%, ${Math.round(item.groundY)}%) where smaller groundY is farther/back.`
      : '';
    const intent = item.layoutIntent ? ` Composition intent: ${item.layoutIntent}.` : '';
    const season = item.seasonCue ? ` Seasonal cue: ${item.seasonCue}` : '';
    return `${item.code}: place ${item.quantity} ${item.commonName} (${item.scientificName}) as ${patternDescription[pattern]} in the ${row} row at the ${position}.${ground}${intent} Show a ${scale} relative canopy while respecting the ${item.spacingCm[0]}-${item.spacingCm[1]} cm plan. Recently planted, healthy and established, not overgrown. Use ${item.colors.join('/')} color cues.${season}`;
  });
}
