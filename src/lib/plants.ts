import type { Plant, ClimateData, PlantRecommendation } from '@/types';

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

export function getClimateZoneLabel(climateData: ClimateData): string {
  const avgTemp = climateData.avgTemp;
  if (avgTemp > 75) return 'Warm Inland';
  if (avgTemp > 65) return 'Mediterranean';
  if (avgTemp > 55) return 'Coastal';
  return 'Cool Coastal';
}

export function getRecommendedPlants(climateData: ClimateData): Plant[] {
  const zone = getClimateZoneLabel(climateData);
  return californiaPlants.filter((p) =>
    p.climateZone.some((z) => zone.includes(z) || z.includes(zone.split(' ')[0]))
  );
}

export function getCompanionPlants(plantId: string): Plant[] {
  const plant = californiaPlants.find((p) => p.id === plantId);
  if (!plant) return [];
  return plant.companionPlants
    .map((id) => californiaPlants.find((p) => p.id === id))
    .filter((p): p is Plant => p !== undefined);
}

export function filterPlantsByConditions(conditions: Partial<Plant>): Plant[] {
  return californiaPlants.filter((plant) => {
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
  selectedPlants: string[]
): PlantRecommendation[] {
  const recommended = getRecommendedPlants(climateData);

  // Score each plant by how well it matches the climate
  const scored = recommended.map((plant) => {
    const zone = getClimateZoneLabel(climateData);
    const zoneMatch = plant.climateZone.some(
      (z) => zone.includes(z) || z.includes(zone.split(' ')[0])
    );
    const waterMatch = plant.waterNeeds === 'low' && (zone.includes('Inland') || zone.includes('Desert'));
    const sunMatch = plant.sunNeeds === 'full';

    let matchScore = 0;
    if (zoneMatch) matchScore += 40;
    if (waterMatch) matchScore += 30;
    if (sunMatch) matchScore += 20;

    // Bonus for companion compatibility with selected plants
    if (selectedPlants.length > 0) {
      const companions = plant.companionPlants;
      const hasMatch = selectedPlants.some((selected) => companions.includes(selected));
      if (hasMatch) matchScore += 10;
    }

    const reason = generateReason(plant, zone);

    return { id: plant.id, plant, reason, matchScore };
  });

  return scored.sort((a, b) => b.matchScore - a.matchScore).slice(0, 8);
}

function generateReason(plant: Plant, zone: string): string {
  if (plant.waterNeeds === 'low') {
    return `Drought-tolerant ${plant.type} that thrives in ${zone} climates. ${plant.description.split('.')[0]}.`;
  }
  return `Well-suited for ${zone} gardens. ${plant.description.split('.')[0]}.`;
}
