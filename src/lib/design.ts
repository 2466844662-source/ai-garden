import type {
  ClimateData,
  DesignConcept,
  IdentifiedPlant,
  PlantRecommendation,
  PreferenceAnswers,
  PreviewFeedback,
} from '@/types';

export const defaultPreferences: PreferenceAnswers = {
  purpose: 'Relaxing outdoor retreat',
  style: 'Natural cottage garden',
  maintenance: 'low',
  budget: 'medium',
  preserveExisting: 'replace',
  colors: ['green', 'purple', 'white'],
  plantMood: ['soft texture', 'seasonal flowers'],
  avoid: ['high-maintenance plants'],
  extraNotes: '',
};

export const preferenceQuestions = [
  {
    id: 'purpose',
    title: 'What do you want this garden to do?',
    helper: 'Pick the main experience you want from the space.',
    options: ['Relaxing outdoor retreat', 'Family gathering spot', 'Low-water curb appeal', 'Pollinator-friendly garden'],
  },
  {
    id: 'style',
    title: 'Which style feels closest?',
    helper: 'You can revise this later from the preview feedback.',
    options: ['Natural cottage garden', 'Modern minimal garden', 'Mediterranean courtyard', 'Wild native meadow'],
  },
  {
    id: 'maintenance',
    title: 'How much care are you comfortable with?',
    helper: 'This affects plant selection and layout density.',
    options: ['low', 'medium', 'high', 'not-sure'],
  },
  {
    id: 'budget',
    title: 'What budget level should the design target?',
    helper: 'The first version can stay approximate.',
    options: ['low', 'medium', 'high', 'not-sure'],
  },
  {
    id: 'preserveExisting',
    title: 'Should the design preserve existing plants?',
    helper: 'Use this instead of plant identification for the first design pass.',
    options: ['replace', 'keep-mature', 'keep-marked'],
  },
  {
    id: 'colors',
    title: 'Which colors should lead the planting palette?',
    helper: 'Choose a few; the AI will balance them with greenery.',
    options: ['green', 'purple', 'white', 'pink', 'yellow', 'blue'],
    multi: true,
  },
  {
    id: 'plantMood',
    title: 'What plant feeling do you like?',
    helper: 'This gives the design personality beyond plant names.',
    options: ['soft texture', 'seasonal flowers', 'fragrant herbs', 'architectural shapes', 'native habitat'],
    multi: true,
  },
  {
    id: 'avoid',
    title: 'Anything to avoid?',
    helper: 'Useful for pets, allergies, maintenance, or personal taste.',
    options: ['thorny plants', 'high-maintenance plants', 'strong fragrance', 'messy fruit', 'bright orange flowers'],
    multi: true,
  },
] as const;

export function createDesignConcepts(
  preferences: PreferenceAnswers,
  recommendations: PlantRecommendation[],
  climateData: ClimateData,
  selectedPlants: IdentifiedPlant[]
): DesignConcept[] {
  const primaryPlants = recommendations.slice(0, 5).map((rec) => rec.plant.id);
  const lowWaterPlants = recommendations
    .filter((rec) => rec.plant.waterNeeds === 'low')
    .slice(0, 5)
    .map((rec) => rec.plant.id);
  const floweringPlants = recommendations
    .filter((rec) => rec.plant.type === 'flower' || rec.plant.type === 'shrub')
    .slice(0, 5)
    .map((rec) => rec.plant.id);
  const existingNames = selectedPlants.filter((plant) => plant.selected).map((plant) => plant.commonName);
  const selectedContext = existingNames.length
    ? `Works around existing ${existingNames.join(', ')}.`
    : preferences.preserveExisting === 'replace'
      ? 'Treats the space as a fresh redesign with new planting.'
      : 'Preserves healthy existing structure where practical.';

  return [
    {
      id: 'balanced-retreat',
      name: 'Balanced Retreat',
      description: `${preferences.style} for ${preferences.purpose.toLowerCase()}. ${selectedContext}`,
      style: preferences.style,
      maintenance: preferences.maintenance === 'not-sure' ? 'low to medium' : preferences.maintenance,
      waterUse: climateData.avgTemp > 72 ? 'water-wise' : 'moderate',
      palette: preferences.colors.length ? preferences.colors : defaultPreferences.colors,
      plantIds: primaryPlants,
      selected: true,
    },
    {
      id: 'low-care-seasonal',
      name: 'Low-Care Seasonal',
      description: 'A simpler layout with repeat planting blocks, easy pruning, and reliable seasonal color.',
      style: preferences.style.includes('Modern') ? 'Modern low-care garden' : 'Clean natural planting',
      maintenance: 'low',
      waterUse: 'low',
      palette: ['green', ...preferences.colors.slice(0, 2)],
      plantIds: lowWaterPlants.length ? lowWaterPlants : primaryPlants,
      selected: false,
    },
    {
      id: 'flower-rich-habitat',
      name: 'Flower-Rich Habitat',
      description: 'A softer design direction with pollinator value, layered texture, and more visible blooms.',
      style: 'Layered cottage habitat',
      maintenance: preferences.maintenance === 'high' ? 'medium to high' : 'medium',
      waterUse: 'moderate',
      palette: preferences.colors.length ? preferences.colors : ['green', 'purple', 'pink'],
      plantIds: floweringPlants.length ? floweringPlants : primaryPlants,
      selected: false,
    },
  ];
}

export function buildFeedbackPrompt(feedback?: PreviewFeedback | null): string {
  if (!feedback) return '';
  const reasons = feedback.reasons.length ? feedback.reasons.join(', ') : 'general refinement';
  return `User feedback: ${feedback.rating}. Revise for: ${reasons}. ${feedback.notes}`.trim();
}
