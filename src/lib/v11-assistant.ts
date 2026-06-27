import { californiaPlantDatabase, enrichPlant, getClimateZoneLabel } from '@/lib/plants';
import type {
  CareScheduleItem,
  ClimateData,
  GardenAnalysis,
  LocationData,
  Plant,
  PlantRecommendation,
  PreferenceAnswers,
  Season,
  WaterNeeds,
} from '@/types';

export type CareTaskPriority = 'high' | 'medium' | 'low';
export type CareTaskCategory = 'water' | 'prune' | 'inspect' | 'seasonal' | 'setup';
export type TrendSourceType = 'curated' | 'plant-library' | 'local-fit';

export interface PlantProfile {
  id: string;
  name: string;
  scientificName: string;
  type: Plant['type'];
  waterNeeds: WaterNeeds;
  maintenance: Plant['maintenance'];
  sunNeeds: Plant['sunNeeds'];
  careTips: string;
  seasonalCue: string;
  matchScore: number;
  gardenMatchScore: number;
  localTrendScore: number;
}

export interface CareTask {
  id: string;
  title: string;
  description: string;
  dueLabel: string;
  priority: CareTaskPriority;
  category: CareTaskCategory;
  plantName?: string;
}

export interface WeeklyReport {
  title: string;
  summary: string;
  metrics: Array<{ label: string; value: string; tone: 'good' | 'watch' | 'neutral' }>;
  risks: string[];
}

export interface TrendRecommendation {
  id: string;
  title: string;
  description: string;
  gardenMatchScore: number;
  localTrendScore: number;
  source: TrendSourceType;
  updatedAt: string;
}

export interface AssistantPlan {
  profiles: PlantProfile[];
  tasks: CareTask[];
  weeklyReport: WeeklyReport;
  seasonalReminders: CareTask[];
  trends: TrendRecommendation[];
}

type Locale = 'en' | 'zh';

const seasonByMonth: Record<number, Season> = {
  0: 'winter',
  1: 'winter',
  2: 'spring',
  3: 'spring',
  4: 'spring',
  5: 'summer',
  6: 'summer',
  7: 'summer',
  8: 'fall',
  9: 'fall',
  10: 'fall',
  11: 'winter',
};

const taskCopy = {
  en: {
    establish: 'Establish new planting',
    establishDesc: 'Deep-water new plants and check that mulch stays 2-3 in away from stems.',
    waterLow: 'Deep soak drought-tolerant plants',
    waterLowDesc: 'Water slowly at the root zone, then let the top soil dry before watering again.',
    waterMed: 'Check soil moisture',
    waterMedDesc: 'Water when the top 2 in of soil are dry, especially during warm inland afternoons.',
    prune: 'Light grooming',
    pruneDesc: 'Remove spent blooms or broken stems; avoid heavy pruning during heat spikes.',
    inspect: 'Pest and stress check',
    inspectDesc: 'Look for curled leaves, crispy edges, aphids, or irrigation overspray.',
    seasonal: 'Seasonal reset',
    seasonalDesc: 'Refresh mulch, clear debris, and confirm irrigation reaches each planting zone.',
    thisWeek: 'This week',
    weekend: 'Weekend',
    nextWeek: 'Next week',
    monthly: 'Monthly',
  },
  zh: {
    establish: '新种植物定根',
    establishDesc: '深浇新种植物，并确认覆盖物与茎基部保持 2-3 英寸距离。',
    waterLow: '耐旱植物深浇',
    waterLowDesc: '在根区慢浇，等表层土重新变干后再浇下一次。',
    waterMed: '检查土壤湿度',
    waterMedDesc: '表层约 2 英寸土变干再浇水，内陆高温下午尤其注意。',
    prune: '轻度整理',
    pruneDesc: '剪掉残花和折断枝条；热浪期间避免重剪。',
    inspect: '病虫害与压力检查',
    inspectDesc: '观察卷叶、焦边、蚜虫或喷灌漂移。',
    seasonal: '季节整理',
    seasonalDesc: '补充覆盖物、清理枯叶，并确认每个种植区都有灌溉覆盖。',
    thisWeek: '本周',
    weekend: '周末',
    nextWeek: '下周',
    monthly: '每月',
  },
};

function clampScore(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function plantName(plant: Plant, locale: Locale) {
  return locale === 'zh'
    ? plant.displayNameZh || plant.chineseName || plant.commonName
    : plant.displayNameEn || plant.commonName;
}

function localTrendScore(plant: Plant, recommendationScore: number) {
  const enriched = enrichPlant(plant);
  let score = 45 + recommendationScore * 0.22;
  if (enriched.waterNeeds === 'low') score += 10;
  if (enriched.styleTags?.includes('native')) score += 9;
  if (enriched.styleTags?.includes('mediterranean')) score += 7;
  if (enriched.useCases?.includes('pollinator')) score += 5;
  if (enriched.evergreen) score += 3;
  return clampScore(score);
}

function gardenMatchScore(plant: Plant, recommendationScore: number, preferences?: PreferenceAnswers | null) {
  const enriched = enrichPlant(plant);
  let score = 46 + recommendationScore * 0.34;
  if (preferences?.maintenance === 'low' && enriched.maintenance === 'low') score += 8;
  if (preferences?.colors?.some((color) => enriched.color.includes(color))) score += 6;
  if (preferences?.style && enriched.styleTags?.some((tag) => preferences.style.toLowerCase().includes(tag))) score += 6;
  if (preferences?.budget === 'low' && enriched.waterNeeds === 'low') score += 4;
  return clampScore(score);
}

function recommendationFallback(climateData: ClimateData | null): PlantRecommendation[] {
  const candidates = californiaPlantDatabase
    .filter((plant) => {
      if (!climateData) return true;
      const zone = getClimateZoneLabel(climateData);
      return plant.climateZone.some((entry) => zone.includes(entry) || entry.includes(zone.split(' ')[0]));
    })
    .slice(0, 6);

  return candidates.map((plant, index) => ({
    id: plant.id,
    plant,
    reason: plant.description,
    matchScore: 88 - index * 4,
  }));
}

export function buildV11AssistantPlan({
  recommendations,
  climateData,
  location,
  preferences,
  gardenAnalysis,
  locale,
  now = new Date(),
}: {
  recommendations: PlantRecommendation[];
  climateData: ClimateData | null;
  location: LocationData | null;
  preferences?: PreferenceAnswers | null;
  gardenAnalysis?: GardenAnalysis | null;
  locale: Locale;
  now?: Date;
}): AssistantPlan {
  const copy = taskCopy[locale];
  const activeRecommendations = recommendations.length ? recommendations : recommendationFallback(climateData);
  const season = seasonByMonth[now.getMonth()];
  const updatedAt = now.toISOString();

  const profiles = activeRecommendations.slice(0, 8).map((rec) => {
    const enriched = enrichPlant(rec.plant);
    return {
      id: enriched.id,
      name: plantName(enriched, locale),
      scientificName: enriched.scientificName,
      type: enriched.type,
      waterNeeds: enriched.waterNeeds,
      maintenance: enriched.maintenance,
      sunNeeds: enriched.sunNeeds,
      careTips: enriched.careTips,
      seasonalCue: enriched.seasonalInterest[season],
      matchScore: clampScore(rec.matchScore),
      gardenMatchScore: gardenMatchScore(enriched, rec.matchScore, preferences),
      localTrendScore: localTrendScore(enriched, rec.matchScore),
    };
  });

  const lowWaterPlants = profiles.filter((plant) => plant.waterNeeds === 'low');
  const mediumWaterPlants = profiles.filter((plant) => plant.waterNeeds !== 'low');
  const featuredPlant = profiles[0];

  const tasks: CareTask[] = [
    {
      id: 'establish-week-1',
      title: copy.establish,
      description: copy.establishDesc,
      dueLabel: copy.thisWeek,
      priority: 'high',
      category: 'setup',
    },
    {
      id: 'water-low',
      title: lowWaterPlants.length ? `${copy.waterLow}: ${lowWaterPlants.slice(0, 2).map((plant) => plant.name).join(', ')}` : copy.waterLow,
      description: copy.waterLowDesc,
      dueLabel: copy.weekend,
      priority: climateData && climateData.avgTemp >= 78 ? 'high' : 'medium',
      category: 'water',
    },
    {
      id: 'water-medium',
      title: mediumWaterPlants.length ? `${copy.waterMed}: ${mediumWaterPlants.slice(0, 2).map((plant) => plant.name).join(', ')}` : copy.waterMed,
      description: copy.waterMedDesc,
      dueLabel: copy.nextWeek,
      priority: 'medium',
      category: 'water',
    },
    {
      id: 'inspect-stress',
      title: copy.inspect,
      description: copy.inspectDesc,
      dueLabel: copy.thisWeek,
      priority: 'medium',
      category: 'inspect',
      plantName: featuredPlant?.name,
    },
    {
      id: 'light-prune',
      title: copy.prune,
      description: copy.pruneDesc,
      dueLabel: copy.monthly,
      priority: 'low',
      category: 'prune',
      plantName: featuredPlant?.name,
    },
  ];

  const analysisTasks: CareTask[] = (gardenAnalysis?.careSchedule || []).slice(0, 3).flatMap((item: CareScheduleItem, index) =>
    item.tasks.slice(0, 2).map((task, taskIndex): CareTask => ({
      id: `analysis-${index}-${taskIndex}`,
      title: item.period,
      description: task,
      dueLabel: index === 0 ? copy.thisWeek : copy.nextWeek,
      priority: index === 0 ? 'high' : 'medium',
      category: 'seasonal',
    }))
  );

  const city = location?.cityName || (locale === 'zh' ? '加州花园' : 'California garden');
  const heatRisk = climateData && climateData.avgTemp >= 78;
  const humidityRisk = climateData && climateData.humidity < 35;
  const weeklyReport: WeeklyReport = {
    title: locale === 'zh' ? `${city} 本周养护摘要` : `${city} weekly care brief`,
    summary:
      locale === 'zh'
        ? `当前方案包含 ${profiles.length} 个植物档案。重点是定根深浇、观察热/干压力，并保留低水耗植物的慢节奏养护。`
        : `This plan has ${profiles.length} plant profiles. Focus on establishment watering, heat/dryness checks, and a slow-care rhythm for low-water plants.`,
    metrics: [
      {
        label: locale === 'zh' ? '低水耗植物' : 'Low-water plants',
        value: `${lowWaterPlants.length}/${profiles.length}`,
        tone: lowWaterPlants.length >= Math.ceil(profiles.length / 2) ? 'good' : 'neutral',
      },
      {
        label: locale === 'zh' ? '平均匹配度' : 'Avg. match',
        value: `${profiles.length ? Math.round(profiles.reduce((sum, plant) => sum + plant.gardenMatchScore, 0) / profiles.length) : 0}%`,
        tone: 'good',
      },
      {
        label: locale === 'zh' ? '天气关注' : 'Weather watch',
        value: heatRisk ? (locale === 'zh' ? '热压力' : 'Heat') : humidityRisk ? (locale === 'zh' ? '干燥' : 'Dry') : (locale === 'zh' ? '稳定' : 'Stable'),
        tone: heatRisk || humidityRisk ? 'watch' : 'good',
      },
    ],
    risks: [
      ...(heatRisk ? [locale === 'zh' ? '高温周避免重剪和午间移栽。' : 'Avoid heavy pruning and midday transplanting during hot weeks.'] : []),
      ...(humidityRisk ? [locale === 'zh' ? '低湿度时优先清晨深浇。' : 'Prioritize early-morning deep watering during low humidity.'] : []),
      locale === 'zh' ? '新种植物前 4-6 周不要完全依赖耐旱属性。' : 'Do not rely on drought tolerance during the first 4-6 establishment weeks.',
    ],
  };

  const seasonalReset: CareTask = {
      id: `${season}-reset`,
      title: copy.seasonal,
      description: copy.seasonalDesc,
      dueLabel: locale === 'zh' ? `${seasonLabel(season, locale)}窗口` : `${seasonLabel(season, locale)} window`,
      priority: 'medium',
      category: 'seasonal',
    };
  const seasonalReminders: CareTask[] = [seasonalReset, ...analysisTasks].slice(0, 5);

  const trends = profiles
    .slice()
    .sort((a, b) => b.localTrendScore + b.gardenMatchScore - (a.localTrendScore + a.gardenMatchScore))
    .slice(0, 5)
    .map((profile) => ({
      id: profile.id,
      title: profile.name,
      description:
        locale === 'zh'
          ? `${profile.scientificName} 同时满足当前花园偏好和加州低水耗/地中海趋势。`
          : `${profile.scientificName} fits this garden while matching California low-water and Mediterranean trend signals.`,
      gardenMatchScore: profile.gardenMatchScore,
      localTrendScore: profile.localTrendScore,
      source: 'plant-library' as const,
      updatedAt,
    }));

  return {
    profiles,
    tasks: [...tasks, ...analysisTasks].slice(0, 8),
    weeklyReport,
    seasonalReminders,
    trends,
  };
}

export function seasonLabel(season: Season, locale: Locale) {
  const labels = {
    en: { spring: 'Spring', summer: 'Summer', fall: 'Fall', winter: 'Winter' },
    zh: { spring: '春季', summer: '夏季', fall: '秋季', winter: '冬季' },
  };
  return labels[locale][season];
}
