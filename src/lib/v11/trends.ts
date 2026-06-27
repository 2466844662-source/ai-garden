import type { Plant } from '@/types';
import { californiaPlants, getClimateZoneLabel } from '@/lib/plants';
import { californiaStyles, defaultTrendUpdatedAt, type CaliforniaRegion, type CaliforniaStyle } from './constants';

type TrendRanking = {
  subject_type: 'plant'|'style';
  subject_id: string;
  local_trend_score: number;
  source_summary: unknown;
  updated_at: string;
};

export type TrendInput = {
  region: CaliforniaRegion;
  rankings?: TrendRanking[];
  climate?: string;
  sun?: 'full'|'partial'|'shade';
  water?: 'low'|'medium'|'high';
  maintenance?: 'low'|'medium'|'high'|'not-sure';
  avoid?: string[];
  limit?: number;
};

const regionStyleBoost: Record<CaliforniaRegion, CaliforniaStyle[]> = {
  los_angeles: ['modern_drought_tolerant','water_wise_mediterranean','california_native_meadow'],
  san_diego: ['coastal_softscape','water_wise_mediterranean','pollinator_cottage'],
  bay_area: ['california_native_meadow','shade_woodland','pollinator_cottage'],
  sacramento: ['california_native_meadow','edible_backyard','water_wise_mediterranean'],
  inland_empire: ['desert_sculptural','modern_drought_tolerant','water_wise_mediterranean'],
  coastal: ['coastal_softscape','pollinator_cottage','california_native_meadow'],
  desert: ['desert_sculptural','modern_drought_tolerant','water_wise_mediterranean'],
  northern_california: ['shade_woodland','california_native_meadow','pollinator_cottage'],
};

const unsafeByRegion: Partial<Record<CaliforniaRegion, Set<string>>> = {
  desert: new Set(['jacaranda']),
  inland_empire: new Set(['jacaranda']),
};

function clamp(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function localTrendScore(plantId: string, rankings: TrendRanking[] | undefined, region: CaliforniaRegion) {
  const ranking = rankings?.find((item) => item.subject_type === 'plant' && item.subject_id === plantId);
  if (ranking) return { score: Number(ranking.local_trend_score), updatedAt: ranking.updated_at, sources: ranking.source_summary };
  const seed = Array.from(plantId + region).reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return {
    score: 45 + (seed % 35),
    updatedAt: defaultTrendUpdatedAt,
    sources: [{ source: 'v1.1 curated seed', note: 'Replace with licensed regional ranking feed before public trend claims.' }],
  };
}

function gardenMatchScore(plant: Plant, input: TrendInput) {
  let score = 35;
  const climate = input.climate || '';
  if (climate && plant.climateZone.some((zone) => climate.toLowerCase().includes(zone.toLowerCase()) || zone.toLowerCase().includes(climate.toLowerCase().split(' ')[0] || ''))) score += 30;
  if (!input.climate && plant.climateZone.includes('Mediterranean')) score += 20;
  if (input.sun && plant.sunNeeds === input.sun) score += 15;
  if (input.water && plant.waterNeeds === input.water) score += 10;
  if (input.maintenance && input.maintenance !== 'not-sure' && plant.maintenance === input.maintenance) score += 10;
  if (input.maintenance === 'not-sure' && plant.maintenance === 'low') score += 8;
  return clamp(score);
}

function hardFiltered(plant: Plant, input: TrendInput) {
  const avoid = (input.avoid || []).join(' ').toLowerCase();
  if (avoid && [plant.commonName, plant.chineseName, plant.scientificName, plant.type, plant.waterNeeds, plant.maintenance, ...plant.color].filter(Boolean).some((value) => avoid.includes(String(value).toLowerCase()))) return 'USER_AVOID';
  if (unsafeByRegion[input.region]?.has(plant.id)) return 'REGIONAL_CLIMATE_RISK';
  if (input.climate?.toLowerCase().includes('desert') && plant.waterNeeds === 'high') return 'CLIMATE_WATER_RISK';
  return null;
}

export function buildTrendRecommendations(input: TrendInput) {
  const recommendations = californiaPlants.flatMap((plant) => {
    const filterReason = hardFiltered(plant, input);
    if (filterReason) return [];
    const gardenMatch = gardenMatchScore(plant, input);
    if (gardenMatch < 45) return [];
    const local = localTrendScore(plant.id, input.rankings, input.region);
    const costMaintenance = plant.maintenance === 'low' ? 100 : plant.maintenance === 'medium' ? 70 : 45;
    const blended = clamp(gardenMatch * 0.6 + local.score * 0.3 + costMaintenance * 0.1);
    return [{
      plantId: plant.id,
      commonName: plant.commonName,
      scientificName: plant.scientificName,
      gardenMatch,
      localTrend: clamp(local.score),
      blendedScore: blended,
      region: input.region,
      updatedAt: local.updatedAt,
      sources: local.sources,
      reasons: [
        `${plant.waterNeeds}-water ${plant.type}`,
        `${plant.maintenance}-maintenance care`,
        `Suitable zones: ${plant.climateZone.join(', ')}`,
      ],
    }];
  }).sort((a, b) => b.blendedScore - a.blendedScore || b.gardenMatch - a.gardenMatch).slice(0, input.limit || 12);

  const styles = californiaStyles.map((style) => {
    const local = input.rankings?.find((item) => item.subject_type === 'style' && item.subject_id === style);
    const boosted = regionStyleBoost[input.region].includes(style);
    return {
      styleId: style,
      gardenMatch: boosted ? 82 : 68,
      localTrend: clamp(local ? Number(local.local_trend_score) : boosted ? 76 : 52),
      region: input.region,
      updatedAt: local?.updated_at || defaultTrendUpdatedAt,
      sources: local?.source_summary || [{ source: 'v1.1 curated seed', note: 'Manual curation required before public trend claims.' }],
    };
  }).sort((a, b) => b.localTrend - a.localTrend);

  return { region: input.region, plants: recommendations, styles, guardrails: ['Garden Match and Local Trend are separate signals.', 'Trend never overrides climate, safety, invasive, fire, toxicity, or user avoid filters.', 'Seed trend data must be replaced or reviewed before public launch.'] };
}

export function inferClimateLabel(climate: unknown) {
  if (climate && typeof climate === 'object' && 'avgTemp' in climate && 'humidity' in climate && 'weather' in climate && 'zone' in climate && 'zoneLabel' in climate) {
    return getClimateZoneLabel(climate as any);
  }
  return undefined;
}
