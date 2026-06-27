import { describe, expect, it } from 'vitest';
import { generateCareTasks, summarizeWeeklyReport } from './care';

describe('v1.1 care engine', () => {
  it('creates establishment checks without duplicating removed plants', () => {
    const tasks = generateCareTasks({
      gardenId: 'garden-1',
      from: '2026-06-26',
      horizonDays: 14,
      plants: [
        { id: 'plant-1', plant_id: 'lavender', common_name: 'Lavender', stage: 'establishment', planted_at: '2026-06-25', health_status: 'healthy', light: 'full', water_group: 'low' },
        { id: 'plant-2', plant_id: 'rosemary', common_name: 'Rosemary', stage: 'removed', planted_at: '2026-06-20', health_status: 'healthy', light: 'full', water_group: 'low' },
      ],
    });

    expect(tasks.map((task) => task.taskKey)).toContain('plant:plant-1:establishment:1');
    expect(tasks.some((task) => task.taskKey.includes('plant-2'))).toBe(false);
  });

  it('adds urgent weather tasks only from explicit weather input', () => {
    const tasks = generateCareTasks({
      gardenId: 'garden-1',
      from: '2026-06-26',
      horizonDays: 7,
      includeWeatherRisks: true,
      weather: { heatF: 101, source: 'test forecast' },
      plants: [],
    });

    expect(tasks).toMatchObject([{ type: 'heat', priority: 'urgent', source: 'weather' }]);
  });

  it('summarizes weekly status without sensitive fields', () => {
    const report = summarizeWeeklyReport({
      weekStart: '2026-06-22',
      weekEnd: '2026-06-28',
      tasks: [{ status: 'open', due_date: '2026-06-26', priority: 'high', title: { en: 'Water' }, type: 'watering' }],
      plants: [{ id: 'plant-1', plant_id: 'lavender', common_name: 'Lavender', stage: 'mature', planted_at: null, health_status: 'watch', light: 'full', water_group: 'low' }],
    });

    expect(report.upcoming).toHaveLength(1);
    expect(report.watchPlants).toEqual([{ id: 'plant-1', plantId: 'lavender', commonName: 'Lavender', healthStatus: 'watch' }]);
  });
});
