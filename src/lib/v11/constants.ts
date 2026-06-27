export const californiaRegions = [
  'los_angeles',
  'san_diego',
  'bay_area',
  'sacramento',
  'inland_empire',
  'coastal',
  'desert',
  'northern_california',
] as const;

export type CaliforniaRegion = typeof californiaRegions[number];

export const californiaStyles = [
  'california_native_meadow',
  'water_wise_mediterranean',
  'modern_drought_tolerant',
  'pollinator_cottage',
  'coastal_softscape',
  'desert_sculptural',
  'edible_backyard',
  'shade_woodland',
] as const;

export type CaliforniaStyle = typeof californiaStyles[number];

export const defaultTrendUpdatedAt = '2026-06-26T00:00:00.000Z';

