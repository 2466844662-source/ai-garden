import { enrichPlant, getClimateZoneLabel } from '@/lib/plants';
import type {
  BoardPlantPlacement,
  ClimateData,
  DesignConcept,
  GardenDesignBoard,
  LayoutRole,
  PlantRecommendation,
  PreferenceAnswers,
} from '@/types';

const placementCodes = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

const placementSlots: Array<Pick<BoardPlantPlacement, 'x' | 'y' | 'labelX' | 'labelY'>> = [
  { x: 50, y: 18, labelX: 48, labelY: 9 },
  { x: 25, y: 42, labelX: 18, labelY: 30 },
  { x: 47, y: 46, labelX: 46, labelY: 35 },
  { x: 66, y: 37, labelX: 68, labelY: 24 },
  { x: 73, y: 48, labelX: 78, labelY: 34 },
  { x: 15, y: 66, labelX: 9, labelY: 56 },
  { x: 63, y: 68, labelX: 66, labelY: 58 },
  { x: 48, y: 76, labelX: 49, labelY: 86 },
];

const roleRank: Record<LayoutRole, number> = {
  background: 0,
  focal: 1,
  main: 2,
  mid: 3,
  edge: 4,
  groundcover: 5,
};

export function buildGardenDesignBoard({
  recommendations,
  selectedConcept,
  climateData,
  preferences,
}: {
  recommendations: PlantRecommendation[];
  selectedConcept?: DesignConcept | null;
  climateData: ClimateData;
  preferences?: PreferenceAnswers | null;
}): GardenDesignBoard {
  const selectedPlantIds = new Set(selectedConcept?.plantIds || []);
  const selected = recommendations
    .filter((rec) => selectedPlantIds.size === 0 || selectedPlantIds.has(rec.plant.id))
    .map((rec) => enrichPlant(rec.plant))
    .sort((a, b) => roleRank[a.layoutRole] - roleRank[b.layoutRole])
    .slice(0, placementCodes.length);

  const placements: BoardPlantPlacement[] = selected.map((plant, index) => ({
    code: placementCodes[index],
    plantId: plant.id,
    role: plant.layoutRole,
    spacingCm: plant.spacingCm,
    matureSpreadCm: plant.matureSpreadCm,
    labelColor: plant.boardLabelColor,
    ...placementSlots[index],
  }));

  const zone = getClimateZoneLabel(climateData);
  const lowWaterCount = selected.filter((plant) => plant.waterNeeds === 'low').length;
  const evergreenCount = selected.filter((plant) => plant.evergreen).length;
  const palette = selectedConcept?.palette?.join(' / ') || preferences?.colors.join(' / ') || 'green / seasonal color';

  return {
    placements,
    keyPoints: [
      `Layering moves from taller background structure to mid-height seasonal color and low groundcover at the path edge.`,
      `${lowWaterCount} of ${selected.length} selected plants are low-water choices for ${zone} conditions.`,
      `The palette keeps ${palette} as the visual anchor while preserving open spacing between plant groups.`,
      `${evergreenCount} evergreen or structural plants keep the bed readable outside peak bloom.`,
    ],
    tips: [
      'Group plants in repeated drifts instead of single scattered specimens.',
      'Keep crowns slightly above mulch and avoid burying stems after planting.',
      'Water deeply during establishment, then reduce frequency for low-water plants.',
      'Deadhead spent flowers and lightly prune after bloom to encourage fresh growth.',
    ],
  };
}
