import { describe, expect, it } from 'vitest';
import { buildTrendRecommendations } from './trends';

describe('v1.1 trend recommendations', () => {
  it('keeps garden match and local trend as separate scores', () => {
    const result = buildTrendRecommendations({
      region: 'los_angeles',
      climate: 'Mediterranean',
      sun: 'full',
      water: 'low',
      maintenance: 'low',
      limit: 3,
      rankings: [{ subject_type: 'plant', subject_id: 'lavender', local_trend_score: 99, source_summary: [{ source: 'test' }], updated_at: '2026-06-26T00:00:00.000Z' }],
    });

    expect(result.plants[0]).toHaveProperty('gardenMatch');
    expect(result.plants[0]).toHaveProperty('localTrend');
    expect(result.guardrails[1]).toContain('Trend never overrides');
  });

  it('applies user avoid as a hard filter', () => {
    const result = buildTrendRecommendations({
      region: 'los_angeles',
      climate: 'Mediterranean',
      avoid: ['lavender'],
      limit: 50,
      rankings: [{ subject_type: 'plant', subject_id: 'lavender', local_trend_score: 100, source_summary: [], updated_at: '2026-06-26T00:00:00.000Z' }],
    });

    expect(result.plants.some((plant) => plant.plantId === 'lavender')).toBe(false);
  });
});
