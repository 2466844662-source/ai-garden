import { describe, expect, it } from 'vitest';
import { generatePlacementsFromMask, type PlantingMaskAnalysis } from './placement-engine';
import type { PlantRecommendation } from '@/types';

function plant(id: string, layoutRole: PlantRecommendation['plant']['layoutRole'], type: PlantRecommendation['plant']['type'] = 'shrub'): PlantRecommendation {
  return {
    id: `${id}-rec`,
    reason: 'Good match.',
    matchScore: 90,
    plant: {
      id,
      commonName: id,
      scientificName: id,
      type,
      waterNeeds: 'low',
      sunNeeds: 'full',
      climateZone: ['9b'],
      bloomSeason: ['summer'],
      color: ['green'],
      height: 'medium',
      maintenance: 'low',
      companionPlants: [],
      description: 'Plant.',
      careTips: 'Water.',
      layoutRole,
      spacingCm: [45, 60],
      matureSpreadCm: [45, 60],
    },
  };
}

function rectangularMask(): PlantingMaskAnalysis {
  const samples = [];
  for (let y = 24; y <= 88; y += 8) {
    for (let x = 8; x <= 88; x += 8) samples.push({ x, y });
  }
  return {
    width: 100,
    height: 100,
    samples,
    bounds: { minX: 8, maxX: 88, minY: 24, maxY: 88 },
    areaRatio: 0.24,
  };
}

describe('placement engine perspective layout', () => {
  it('uses calibrated ground-plane coordinates for oblique photos', () => {
    const placements = generatePlacementsFromMask({
      mask: rectangularMask(),
      recommendations: [
        plant('background', 'background'),
        plant('main', 'main'),
        plant('edge', 'edge', 'flower'),
      ],
      selectedConcept: null,
      perspectiveCalibration: {
        source: 'manual',
        semantic: 'back-left-back-right-front-right-front-left',
        points: [{ x: 48, y: 30 }, { x: 88, y: 34 }, { x: 68, y: 86 }, { x: 8, y: 78 }],
      },
    });
    expect(placements).toHaveLength(3);
    expect(placements.every((placement) => typeof placement.groundX === 'number' && typeof placement.groundY === 'number')).toBe(true);
    expect(placements.every((placement) => placement.layoutIntent === 'diagonal-layered')).toBe(true);
    const byRow = Object.fromEntries(placements.map((placement) => [placement.row, placement]));
    expect(byRow.back.groundY).toBeLessThan(byRow.middle.groundY);
    expect(byRow.middle.groundY).toBeLessThan(byRow.front.groundY);
  });
});
