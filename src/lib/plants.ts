import type {
  Plant,
  ClimateData,
  LayoutRole,
  PlantRecommendation,
  PlantStyleTag,
  PlantUseCase,
  PreferenceAnswers,
  Season,
  SeasonalInterest,
} from '@/types';

type PlantDatabaseEntry = Plant & {
  seasonalInterest: SeasonalInterest;
  bestMonths: number[];
  evergreen: boolean;
  heatTolerance: 'low' | 'medium' | 'high';
  frostTolerance: 'low' | 'medium' | 'high';
  styleTags: PlantStyleTag[];
  useCases: PlantUseCase[];
  imagePromptHint: string;
  layoutRole: LayoutRole;
  spacingCm: [number, number];
  matureSpreadCm: [number, number];
  boardLabelColor: string;
  displayNameZh: string;
  displayNameEn: string;
};

type PlantMarketSignal = {
  trendScore: number;
  availabilityScore: number;
};

const defaultMarketSignal: PlantMarketSignal = {
  trendScore: 5,
  availabilityScore: 6,
};

const plantMarketSignals: Record<string, PlantMarketSignal> = {
  ceanothus: { trendScore: 15, availabilityScore: 9 },
  escalonia: { trendScore: 8, availabilityScore: 8 },
  callistemon: { trendScore: 10, availabilityScore: 9 },
  lavender: { trendScore: 16, availabilityScore: 14 },
  california_poppy: { trendScore: 15, availabilityScore: 10 },
  echinacea: { trendScore: 14, availabilityScore: 12 },
  cosmos: { trendScore: 10, availabilityScore: 12 },
  agapanthus: { trendScore: 9, availabilityScore: 13 },
  rosemary: { trendScore: 15, availabilityScore: 14 },
  sage: { trendScore: 14, availabilityScore: 13 },
  thyme: { trendScore: 12, availabilityScore: 13 },
  oregano: { trendScore: 9, availabilityScore: 12 },
  aloe: { trendScore: 10, availabilityScore: 13 },
  agave: { trendScore: 16, availabilityScore: 12 },
  sedum: { trendScore: 12, availabilityScore: 12 },
  echeveria: { trendScore: 9, availabilityScore: 12 },
  fountain_grass: { trendScore: 13, availabilityScore: 11 },
  blue_fescue: { trendScore: 12, availabilityScore: 11 },
  carex: { trendScore: 13, availabilityScore: 8 },
  olive: { trendScore: 14, availabilityScore: 10 },
  crepe_myrtle: { trendScore: 8, availabilityScore: 12 },
  jacaranda: { trendScore: 7, availabilityScore: 8 },
};

export const californiaPlants: Plant[] = [
  // === Shrubs ===
  {
    id: 'ceanothus',
    commonName: 'California Lilac',
    chineseName: '加州丁香',
    scientificName: 'Ceanothus',
    type: 'shrub',
    waterNeeds: 'low',
    sunNeeds: 'full',
    climateZone: ['Mediterranean', 'Coastal', 'Inland'],
    bloomSeason: ['Spring', 'Summer'],
    color: ['blue', 'purple'],
    height: '3-8 ft',
    maintenance: 'low',
    companionPlants: ['salvia', 'escalonia'],
    description: 'A drought-tolerant evergreen shrub with vibrant blue flower clusters. Native to California and perfect for water-wise gardens.',
    careTips: 'Water deeply but infrequently. Prune after flowering. Tolerates poor soil.',
  },
  {
    id: 'escalonia',
    commonName: 'Escallonia',
    chineseName: '红果树',
    scientificName: 'Escallonia',
    type: 'shrub',
    waterNeeds: 'medium',
    sunNeeds: 'full',
    climateZone: ['Mediterranean', 'Coastal'],
    bloomSeason: ['Summer'],
    color: ['pink', 'red', 'white'],
    height: '4-10 ft',
    maintenance: 'low',
    companionPlants: ['lavender', 'rosemary'],
    description: 'Evergreen shrub with glossy leaves and clusters of trumpet-shaped flowers. Great for hedges and coastal gardens.',
    careTips: 'Tolerates salt spray. Prune in late winter. Prefers well-drained soil.',
  },
  {
    id: 'callistemon',
    commonName: 'Bottlebrush',
    chineseName: '红千层',
    scientificName: 'Callistemon',
    type: 'shrub',
    waterNeeds: 'low',
    sunNeeds: 'full',
    climateZone: ['Mediterranean', 'Coastal', 'Inland'],
    bloomSeason: ['Spring', 'Summer'],
    color: ['red'],
    height: '6-15 ft',
    maintenance: 'low',
    companionPlants: ['lavender', 'salvia'],
    description: 'Showy red bottlebrush-shaped flowers attract hummingbirds. Extremely drought-tolerant once established.',
    careTips: 'Prune after flowering to maintain shape. Tolerates poor soil and occasional flooding.',
  },
  // === Flowers ===
  {
    id: 'lavender',
    commonName: 'Lavender',
    chineseName: '薰衣草',
    scientificName: 'Lavandula',
    type: 'flower',
    waterNeeds: 'low',
    sunNeeds: 'full',
    climateZone: ['Mediterranean', 'Coastal', 'Inland', 'Desert'],
    bloomSeason: ['Spring', 'Summer'],
    color: ['purple', 'blue', 'pink'],
    height: '1-3 ft',
    maintenance: 'low',
    companionPlants: ['rosemary', 'sage', 'california_poppy'],
    description: 'Fragrant purple flower spikes with silvery-green foliage. A classic Mediterranean garden staple.',
    careTips: 'Prune after flowering. Needs excellent drainage. Cut back in fall.',
  },
  {
    id: 'california_poppy',
    commonName: 'California Poppy',
    chineseName: '花菱草',
    scientificName: 'Eschscholzia californica',
    type: 'flower',
    waterNeeds: 'low',
    sunNeeds: 'full',
    climateZone: ['Mediterranean', 'Coastal', 'Inland', 'Desert'],
    bloomSeason: ['Spring', 'Summer'],
    color: ['orange', 'yellow', 'red'],
    height: '6-18 in',
    maintenance: 'low',
    companionPlants: ['lavender', 'salvia', 'cosmos'],
    description: 'California state flower. Golden-orange blooms close at night. Self-seeds readily for a natural look.',
    careTips: 'Sow seeds directly in fall. Do not overwater. Deadhead to extend blooming.',
  },
  {
    id: 'echinacea',
    commonName: 'Coneflower',
    chineseName: '紫锥花',
    scientificName: 'Echinacea purpurea',
    type: 'flower',
    waterNeeds: 'low',
    sunNeeds: 'full',
    climateZone: ['Mediterranean', 'Inland'],
    bloomSeason: ['Summer', 'Fall'],
    color: ['purple', 'pink', 'white'],
    height: '2-4 ft',
    maintenance: 'low',
    companionPlants: ['lavender', 'salvia', 'cosmos'],
    description: 'Daisy-like flowers with prominent cone centers. Attracts butterflies and birds. Drought-tolerant perennial.',
    careTips: 'Divide every 3-4 years. Leave seed heads for winter bird food. Cut back in spring.',
  },
  {
    id: 'cosmos',
    commonName: 'Cosmos',
    chineseName: '波斯菊',
    scientificName: 'Cosmos bipinnatus',
    type: 'flower',
    waterNeeds: 'low',
    sunNeeds: 'full',
    climateZone: ['Mediterranean', 'Coastal', 'Inland'],
    bloomSeason: ['Summer', 'Fall'],
    color: ['pink', 'white', 'purple', 'red'],
    height: '2-4 ft',
    maintenance: 'low',
    companionPlants: ['lavender', 'california_poppy', 'salvia'],
    description: 'Easy-to-grow annual with delicate foliage and colorful blooms. Excellent for cutting gardens.',
    careTips: 'Deadhead regularly. Tolerates poor soil. Self-seeds readily.',
  },
  {
    id: 'agapanthus',
    commonName: 'Lily of the Nile',
    chineseName: '百子莲',
    scientificName: 'Agapanthus',
    type: 'flower',
    waterNeeds: 'medium',
    sunNeeds: 'full',
    climateZone: ['Mediterranean', 'Coastal'],
    bloomSeason: ['Summer'],
    color: ['blue', 'white', 'purple'],
    height: '2-4 ft',
    maintenance: 'low',
    companionPlants: ['lavender', 'rosemary', 'salvia'],
    description: 'Striking spherical clusters of blue or white flowers on tall stems. Evergreen in mild climates.',
    careTips: 'Divide every 4-5 years. Cut spent flower stalks. Tolerates coastal conditions.',
  },
  // === Herbs ===
  {
    id: 'rosemary',
    commonName: 'Rosemary',
    chineseName: '迷迭香',
    scientificName: 'Salvia rosmarinus',
    type: 'herb',
    waterNeeds: 'low',
    sunNeeds: 'full',
    climateZone: ['Mediterranean', 'Coastal', 'Inland'],
    bloomSeason: ['Spring', 'Summer'],
    color: ['blue', 'purple'],
    height: '2-6 ft',
    maintenance: 'low',
    companionPlants: ['lavender', 'sage', 'thyme'],
    description: 'Aromatic evergreen herb with needle-like leaves. Versatile culinary herb and ornamental plant.',
    careTips: 'Prune regularly to prevent woodiness. Good drainage essential. Protect from frost.',
  },
  {
    id: 'sage',
    commonName: 'Sage',
    chineseName: '鼠尾草',
    scientificName: 'Salvia officinalis',
    type: 'herb',
    waterNeeds: 'low',
    sunNeeds: 'full',
    climateZone: ['Mediterranean', 'Coastal', 'Inland'],
    bloomSeason: ['Spring', 'Summer'],
    color: ['purple', 'blue', 'pink'],
    height: '1-3 ft',
    maintenance: 'low',
    companionPlants: ['rosemary', 'lavender', 'thyme'],
    description: 'Fragrant herb with soft gray-green leaves and spikes of purple flowers. Attracts bees and butterflies.',
    careTips: 'Replace plants every 3-4 years. Prune after flowering. Well-drained soil essential.',
  },
  {
    id: 'thyme',
    commonName: 'Thyme',
    chineseName: '百里香',
    scientificName: 'Thymus vulgaris',
    type: 'herb',
    waterNeeds: 'low',
    sunNeeds: 'full',
    climateZone: ['Mediterranean', 'Coastal', 'Inland'],
    bloomSeason: ['Spring', 'Summer'],
    color: ['purple', 'pink', 'white'],
    height: '6-12 in',
    maintenance: 'low',
    companionPlants: ['rosemary', 'sage', 'lavender'],
    description: 'Low-growing aromatic herb perfect for ground cover. Tiny leaves and delicate flower clusters.',
    careTips: 'Trim after flowering to keep compact. Replace every 3-4 years. Excellent drainage needed.',
  },
  {
    id: 'oregano',
    commonName: 'Oregano',
    chineseName: '牛至',
    scientificName: 'Origanum vulgare',
    type: 'herb',
    waterNeeds: 'low',
    sunNeeds: 'full',
    climateZone: ['Mediterranean', 'Coastal', 'Inland'],
    bloomSeason: ['Summer'],
    color: ['pink', 'white', 'purple'],
    height: '1-2 ft',
    maintenance: 'low',
    companionPlants: ['thyme', 'sage', 'rosemary'],
    description: 'Culinary herb with spreading habit and small pink flowers. Attracts pollinators.',
    careTips: 'Cut back after flowering. Divide every 3 years. Tolerates poor soil.',
  },
  // === Succulents ===
  {
    id: 'aloe',
    commonName: 'Aloe Vera',
    chineseName: '芦荟',
    scientificName: 'Aloe barbadensis miller',
    type: 'succulent',
    waterNeeds: 'low',
    sunNeeds: 'full',
    climateZone: ['Mediterranean', 'Coastal', 'Desert'],
    bloomSeason: ['Winter', 'Spring'],
    color: ['yellow', 'orange', 'red'],
    height: '1-2 ft',
    maintenance: 'low',
    companionPlants: ['agave', 'sedum', 'echeveria'],
    description: 'Iconic succulent with thick, fleshy leaves. Produces tall spikes of tubular flowers.',
    careTips: 'Water sparingly. Protect from frost. Remove offsets to propagate.',
  },
  {
    id: 'agave',
    commonName: 'Agave',
    chineseName: '龙舌兰',
    scientificName: 'Agave americana',
    type: 'succulent',
    waterNeeds: 'low',
    sunNeeds: 'full',
    climateZone: ['Mediterranean', 'Coastal', 'Desert'],
    bloomSeason: ['Summer'],
    color: ['yellow'],
    height: '3-6 ft',
    maintenance: 'low',
    companionPlants: ['aloe', 'sedum', 'lavender'],
    description: 'Dramatic architectural succulent with bold rosette form. Extremely drought-tolerant.',
    careTips: 'Remove spent leaves. Watch for sharp leaf tips. Blooms only once then dies.',
  },
  {
    id: 'sedum',
    commonName: 'Stonecrop',
    chineseName: '景天',
    scientificName: 'Sedum',
    type: 'succulent',
    waterNeeds: 'low',
    sunNeeds: 'full',
    climateZone: ['Mediterranean', 'Coastal', 'Inland'],
    bloomSeason: ['Summer', 'Fall'],
    color: ['pink', 'yellow', 'white', 'red'],
    height: '4-24 in',
    maintenance: 'low',
    companionPlants: ['agave', 'aloe', 'lavender'],
    description: 'Versatile succulent ground cover with star-shaped flowers. Perfect for rock gardens and borders.',
    careTips: 'Divide when clumps become crowded. Cut back after flowering. Very drought-tolerant.',
  },
  {
    id: 'echeveria',
    commonName: 'Echeveria',
    chineseName: '莲花掌',
    scientificName: 'Echeveria',
    type: 'succulent',
    waterNeeds: 'low',
    sunNeeds: 'partial',
    climateZone: ['Mediterranean', 'Coastal'],
    bloomSeason: ['Spring', 'Summer'],
    color: ['pink', 'red', 'orange', 'yellow'],
    height: '4-12 in',
    maintenance: 'low',
    companionPlants: ['sedum', 'aloe', 'lavender'],
    description: 'Rosette-forming succulent with plump colorful leaves. Excellent in containers and rock gardens.',
    careTips: 'Water at soil level to avoid rot. Remove dead leaves. Protect from frost.',
  },
  // === Grasses ===
  {
    id: 'fountain_grass',
    commonName: 'Fountain Grass',
    chineseName: '狼尾草',
    scientificName: 'Pennisetum setaceum',
    type: 'grass',
    waterNeeds: 'low',
    sunNeeds: 'full',
    climateZone: ['Mediterranean', 'Coastal', 'Inland', 'Desert'],
    bloomSeason: ['Summer', 'Fall'],
    color: ['pink', 'purple', 'white'],
    height: '2-4 ft',
    maintenance: 'low',
    companionPlants: ['lavender', 'salvia', 'agave'],
    description: 'Graceful ornamental grass with arching foliage and fuzzy bottlebrush flower spikes.',
    careTips: 'Cut back in late winter. Divide every 3-4 years. Self-seeds in some areas.',
  },
  {
    id: 'blue_fescue',
    commonName: 'Blue Fescue',
    chineseName: '蓝羊茅',
    scientificName: 'Festuca glauca',
    type: 'grass',
    waterNeeds: 'low',
    sunNeeds: 'full',
    climateZone: ['Mediterranean', 'Coastal'],
    bloomSeason: ['Summer'],
    color: ['blue-green', 'silver'],
    height: '6-12 in',
    maintenance: 'low',
    companionPlants: ['lavender', 'sedum', 'thyme'],
    description: 'Compact clumping grass with striking blue-gray foliage. Perfect for edging and rock gardens.',
    careTips: 'Divide every 2-3 years. Remove dead foliage in spring. Well-drained soil.',
  },
  {
    id: 'carex',
    commonName: 'California Sedge',
    chineseName: '加州苔草',
    scientificName: 'Carex',
    type: 'grass',
    waterNeeds: 'medium',
    sunNeeds: 'partial',
    climateZone: ['Mediterranean', 'Coastal'],
    bloomSeason: ['Spring'],
    color: ['brown', 'green'],
    height: '1-3 ft',
    maintenance: 'low',
    companionPlants: ['fern', 'heuchera', 'astilbe'],
    description: 'Native grass-like sedge perfect for shady areas and rain gardens.',
    careTips: 'Cut back in late winter. Divide in spring. Tolerates clay soil.',
  },
  // === Trees (small) ===
  {
    id: 'olive',
    commonName: 'Olive Tree',
    chineseName: '橄榄树',
    scientificName: 'Olea europaea',
    type: 'tree',
    waterNeeds: 'low',
    sunNeeds: 'full',
    climateZone: ['Mediterranean', 'Coastal', 'Inland'],
    bloomSeason: ['Spring'],
    color: ['white', 'silver'],
    height: '15-30 ft',
    maintenance: 'low',
    companionPlants: ['lavender', 'rosemary', 'sage'],
    description: 'Iconic Mediterranean tree with silvery-gray foliage and edible fruit. Creates elegant garden focal points.',
    careTips: 'Prune in late winter. Very drought-tolerant once established. Fruitless varieties available.',
  },
  {
    id: 'crepe_myrtle',
    commonName: 'Crape Myrtle',
    chineseName: '紫薇',
    scientificName: 'Lagerstroemia indica',
    type: 'tree',
    waterNeeds: 'medium',
    sunNeeds: 'full',
    climateZone: ['Mediterranean', 'Inland'],
    bloomSeason: ['Summer', 'Fall'],
    color: ['pink', 'red', 'purple', 'white'],
    height: '10-20 ft',
    maintenance: 'medium',
    companionPlants: ['lavender', 'fountain_grass', 'sage'],
    description: 'Showy flowering tree with long-lasting summer blooms. Attractive peeling bark and fall color.',
    careTips: 'Prune in late winter. Water regularly during first growing season. Resistant to powdery mildew.',
  },
  {
    id: 'jacaranda',
    commonName: 'Jacaranda',
    chineseName: '蓝花楹',
    scientificName: 'Jacaranda mimosifolia',
    type: 'tree',
    waterNeeds: 'medium',
    sunNeeds: 'full',
    climateZone: ['Mediterranean', 'Coastal'],
    bloomSeason: ['Spring', 'Summer'],
    color: ['purple', 'blue'],
    height: '25-40 ft',
    maintenance: 'medium',
    companionPlants: ['bougainvillea', 'plumbago'],
    description: 'Spectacular tree with fern-like foliage and masses of lavender-blue flowers. Creates purple carpets when in bloom.',
    careTips: 'Plant in protected location. Prune when young to establish structure. Clean up fallen flowers.',
  },
];

// ===== Helper Functions =====

const bloomMonthMap: Record<string, number[]> = {
  Spring: [3, 4, 5],
  Summer: [6, 7, 8],
  Fall: [9, 10, 11],
  Winter: [12, 1, 2],
};

const typeUseCases: Record<Plant['type'], PlantUseCase[]> = {
  shrub: ['structure', 'border', 'privacy'],
  flower: ['border', 'pollinator'],
  herb: ['fragrance', 'border', 'container'],
  succulent: ['container', 'focal-point', 'structure'],
  grass: ['structure', 'border'],
  tree: ['focal-point', 'shade', 'structure'],
};

const typeStyleTags: Record<Plant['type'], PlantStyleTag[]> = {
  shrub: ['mediterranean', 'formal', 'native'],
  flower: ['cottage', 'wild', 'native'],
  herb: ['mediterranean', 'cottage'],
  succulent: ['modern', 'mediterranean'],
  grass: ['modern', 'wild', 'native'],
  tree: ['mediterranean', 'formal'],
};

const roleLabelColors: Record<LayoutRole, string> = {
  background: '#2f6f3e',
  main: '#f3cf32',
  mid: '#d884a6',
  groundcover: '#f8fafc',
  edge: '#8b5cf6',
  focal: '#65a30d',
};

function unique<T>(values: T[]): T[] {
  return Array.from(new Set(values));
}

function monthListForBloomSeasons(seasons: string[]): number[] {
  const months = seasons.flatMap((season) => bloomMonthMap[season] || []);
  return unique(months).sort((a, b) => a - b);
}

function inferEvergreen(plant: Plant): boolean {
  if (plant.evergreen !== undefined) return plant.evergreen;
  if (plant.type === 'flower') return false;
  if (plant.type === 'tree') return plant.id === 'olive';
  return true;
}

function inferHeatTolerance(plant: Plant): 'low' | 'medium' | 'high' {
  if (plant.heatTolerance) return plant.heatTolerance;
  if (plant.waterNeeds === 'low' || plant.climateZone.includes('Desert') || plant.climateZone.includes('Inland')) return 'high';
  if (plant.waterNeeds === 'medium') return 'medium';
  return 'low';
}

function inferFrostTolerance(plant: Plant): 'low' | 'medium' | 'high' {
  if (plant.frostTolerance) return plant.frostTolerance;
  if (plant.climateZone.includes('Coastal') && !plant.climateZone.includes('Inland')) return 'low';
  if (plant.type === 'succulent') return 'low';
  if (plant.type === 'grass' || plant.type === 'shrub') return 'medium';
  return 'medium';
}

function inferStyleTags(plant: Plant): PlantStyleTag[] {
  if (plant.styleTags?.length) return plant.styleTags;
  const tags = [...typeStyleTags[plant.type]];
  if (plant.climateZone.includes('Mediterranean')) tags.push('mediterranean');
  if (plant.id.includes('california') || plant.scientificName.toLowerCase().includes('californ')) tags.push('native');
  if (plant.type === 'grass') tags.push('modern');
  return unique(tags);
}

function inferUseCases(plant: Plant): PlantUseCase[] {
  if (plant.useCases?.length) return plant.useCases;
  const uses = [...typeUseCases[plant.type]];
  if (plant.height.includes('in')) uses.push('groundcover');
  if (plant.color.length > 0 && plant.type !== 'tree') uses.push('pollinator');
  return unique(uses);
}

function inferLayoutRole(plant: Plant): LayoutRole {
  if (plant.layoutRole) return plant.layoutRole;
  if (plant.type === 'tree' || plant.type === 'succulent') return 'focal';
  if (plant.type === 'shrub') return plant.height.includes('10') || plant.height.includes('15') ? 'background' : 'mid';
  if (plant.type === 'grass') return 'edge';
  if (plant.height.includes('in')) return 'groundcover';
  if (plant.type === 'flower') return plant.bloomSeason.length > 1 ? 'main' : 'mid';
  return 'mid';
}

function inferSpacingCm(plant: Plant): [number, number] {
  if (plant.spacingCm) return plant.spacingCm;
  const role = inferLayoutRole(plant);
  if (role === 'background' || plant.type === 'tree') return [80, 120];
  if (role === 'focal') return [70, 100];
  if (role === 'groundcover') return [20, 35];
  if (role === 'edge') return [40, 60];
  return [45, 70];
}

function inferMatureSpreadCm(plant: Plant): [number, number] {
  if (plant.matureSpreadCm) return plant.matureSpreadCm;
  const spacing = inferSpacingCm(plant);
  return [Math.max(20, spacing[0] - 10), Math.max(spacing[1], spacing[0])];
}

function buildSeasonalInterest(plant: Plant): SeasonalInterest {
  if (plant.seasonalInterest) return plant.seasonalInterest;
  const bloom = (season: string) => plant.bloomSeason.includes(season);
  const evergreen = inferEvergreen(plant);
  const bloomColors = plant.color.join(', ');
  const form = `${plant.height} ${plant.type}`;

  return {
    spring: bloom('Spring')
      ? `Spring bloom in ${bloomColors} with fresh ${plant.type} growth.`
      : `Fresh green growth and renewed ${form} structure.`,
    summer: bloom('Summer')
      ? `Summer color in ${bloomColors}, with mature foliage and strong garden presence.`
      : inferHeatTolerance(plant) === 'high'
      ? `Heat-resilient foliage and steady ${form} structure through summer.`
      : `Mature foliage with softer summer texture.`,
    fall: bloom('Fall')
      ? `Late-season flowers in ${bloomColors} with seed heads and warm garden texture.`
      : `Post-bloom texture, seed heads, and visible planting structure.`,
    winter: evergreen
      ? `Evergreen structure keeps the garden composed in winter.`
      : `Dormant winter form with branches and quiet low-care structure.`,
  };
}

export function enrichPlant(plant: Plant): PlantDatabaseEntry {
  const layoutRole = inferLayoutRole(plant);
  return {
    ...plant,
    seasonalInterest: buildSeasonalInterest(plant),
    bestMonths: plant.bestMonths?.length ? plant.bestMonths : monthListForBloomSeasons(plant.bloomSeason),
    evergreen: inferEvergreen(plant),
    heatTolerance: inferHeatTolerance(plant),
    frostTolerance: inferFrostTolerance(plant),
    styleTags: inferStyleTags(plant),
    useCases: inferUseCases(plant),
    layoutRole,
    spacingCm: inferSpacingCm(plant),
    matureSpreadCm: inferMatureSpreadCm(plant),
    boardLabelColor: plant.boardLabelColor || roleLabelColors[layoutRole],
    displayNameZh: plant.displayNameZh || plant.chineseName || plant.commonName,
    displayNameEn: plant.displayNameEn || plant.commonName,
    imagePromptHint:
      plant.imagePromptHint ||
      `${plant.height} ${plant.commonName} ${plant.type}, ${plant.color.join('/')} seasonal color, ${plant.waterNeeds}-water planting`,
  };
}

export const californiaPlantDatabase: PlantDatabaseEntry[] = californiaPlants.map(enrichPlant);

export function getClimateZoneLabel(climateData: ClimateData): string {
  const avgTemp = climateData.avgTemp;
  if (avgTemp > 75) return 'Warm Inland';
  if (avgTemp > 65) return 'Mediterranean';
  if (avgTemp > 55) return 'Coastal';
  return 'Cool Coastal';
}

export function getRecommendedPlants(climateData: ClimateData): Plant[] {
  const zone = getClimateZoneLabel(climateData);
  return californiaPlantDatabase.filter((p) =>
    p.climateZone.some((z) => zone.includes(z) || z.includes(zone.split(' ')[0]))
  );
}

export function getCompanionPlants(plantId: string): Plant[] {
  const plant = californiaPlantDatabase.find((p) => p.id === plantId);
  if (!plant) return [];
  return plant.companionPlants
    .map((id) => californiaPlantDatabase.find((p) => p.id === id))
    .filter((p): p is PlantDatabaseEntry => p !== undefined);
}

export function filterPlantsByConditions(conditions: Partial<Plant>): Plant[] {
  return californiaPlantDatabase.filter((plant) => {
    for (const [key, value] of Object.entries(conditions)) {
      if (value === undefined) continue;
      const plantValue = (plant as any)[key];
      if (Array.isArray(plantValue)) {
        if (typeof value === 'string' && !plantValue.includes(value)) return false;
        if (Array.isArray(value) && !value.some((v) => plantValue.includes(v))) return false;
      } else if (typeof value === 'string' && plantValue !== value) {
        return false;
      }
    }
    return true;
  });
}

export function generateRecommendations(
  climateData: ClimateData,
  selectedPlants: string[],
  preferences?: PreferenceAnswers | null
): PlantRecommendation[] {
  const recommended = getRecommendedPlants(climateData);
  const preferredColors = preferences?.colors || [];
  const preferredStyle = preferences?.style.toLowerCase() || '';
  const preferredMaintenance = preferences?.maintenance;

  // Score each plant by local fit first, then current market signals.
  const scored = recommended.map((plant) => {
    const enriched = enrichPlant(plant);
    const marketSignal = plantMarketSignals[enriched.id] || defaultMarketSignal;
    const zone = getClimateZoneLabel(climateData);
    const zoneMatch = enriched.climateZone.some(
      (z) => zone.includes(z) || z.includes(zone.split(' ')[0])
    );
    const waterMatch = enriched.waterNeeds === 'low' && (zone.includes('Inland') || zone.includes('Desert'));
    const sunMatch = enriched.sunNeeds === 'full';
    const colorMatch = preferredColors.some((color) => enriched.color.includes(color));
    const styleMatch = enriched.styleTags.some((tag) => preferredStyle.includes(tag));
    const maintenanceMatch = preferredMaintenance && preferredMaintenance !== 'not-sure'
      ? enriched.maintenance === preferredMaintenance
      : enriched.maintenance === 'low';

    let matchScore = 0;
    if (zoneMatch) matchScore += 40;
    if (waterMatch) matchScore += 30;
    if (sunMatch) matchScore += 20;
    if (colorMatch) matchScore += 12;
    if (styleMatch) matchScore += 14;
    if (maintenanceMatch) matchScore += 10;
    if (enriched.evergreen) matchScore += 4;
    if (enriched.bestMonths.length >= 3) matchScore += 4;
    matchScore += marketSignal.trendScore;
    matchScore += marketSignal.availabilityScore;

    // Bonus for companion compatibility with selected plants
    if (selectedPlants.length > 0) {
      const companions = enriched.companionPlants;
      const hasMatch = selectedPlants.some((selected) => companions.includes(selected));
      if (hasMatch) matchScore += 10;
    }

    const reason = generateReason(enriched, zone, preferences);

    return { id: enriched.id, plant: enriched, reason, matchScore };
  });

  return scored.sort((a, b) => b.matchScore - a.matchScore).slice(0, 8);
}

function generateReason(plant: PlantDatabaseEntry, zone: string, preferences?: PreferenceAnswers | null): string {
  const style = preferences?.style ? ` Fits the ${preferences.style.toLowerCase()} direction.` : '';
  const season = plant.seasonalInterest.spring.split('.')[0];
  if (plant.waterNeeds === 'low') {
    return `Drought-tolerant ${plant.type} that thrives in ${zone} climates. ${season}.${style}`;
  }
  return `Well-suited for ${zone} gardens. ${season}.${style}`;
}

export function getPlantSeasonalPrompt(plant: Plant, season: Season): string {
  const enriched = enrichPlant(plant);
  return `${enriched.commonName}: ${enriched.seasonalInterest[season]} Visual cue: ${enriched.imagePromptHint}.`;
}
