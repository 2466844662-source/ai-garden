import { describe, expect, it } from 'vitest';
import { buildGardenRenderPlan, coordToSpatialLanguage, deriveVisualScale } from './render-plan';
import type { GardenPreviewRequest, PlantRecommendation } from '@/types';

describe('render plan prompt helpers', () => {
  it('uses full-image coordinates with smaller y at the back', () => {
    expect(coordToSpatialLanguage(0, 0)).toBe('back-left of the full source image');
    expect(coordToSpatialLanguage(33, 33)).toBe('middle-center of the full source image');
    expect(coordToSpatialLanguage(66, 66)).toBe('middle-center of the full source image');
    expect(coordToSpatialLanguage(100, 100)).toBe('front-right of the full source image');
    expect(coordToSpatialLanguage(-10, 120)).toBe('front-left of the full source image');
  });

  it('derives stable visual scales from mature spread and plant type', () => {
    expect(deriveVisualScale([10, 20])).toBe('small');
    expect(deriveVisualScale([30, 50])).toBe('compact');
    expect(deriveVisualScale([70, 100])).toBe('medium');
    expect(deriveVisualScale([130, 180])).toBe('large');
    expect(deriveVisualScale([30, 40], 'tree')).toBe('tree-scale');
  });

  it('carries oblique perspective metadata into the render plan', () => {
    const recommendation = {
      id: 'lavender-rec',
      reason: 'Fits the site.',
      matchScore: 90,
      plant: {
        id: 'lavender',
        commonName: 'Lavender',
        scientificName: 'Lavandula',
        type: 'flower',
        waterNeeds: 'low',
        sunNeeds: 'full',
        climateZone: ['9b'],
        bloomSeason: ['summer'],
        color: ['purple'],
        height: 'medium',
        maintenance: 'low',
        companionPlants: [],
        description: 'Aromatic flower.',
        careTips: 'Trim after bloom.',
        layoutRole: 'mid',
        spacingCm: [45, 60],
        matureSpreadCm: [45, 60],
      },
    } satisfies PlantRecommendation;
    const request = {
      photoPreview: null,
      maskImage: null,
      confirmedPlacements: [{
        code: 'A',
        plantId: 'lavender',
        label: 'Lavender',
        x: 40,
        y: 60,
        labelX: 45,
        labelY: 65,
        layer: 'mid',
        quantity: 3,
        spacingCm: [45, 60],
        reason: 'Good.',
        groundX: 35,
        groundY: 58,
        layoutIntent: 'diagonal-layered',
        photoPerspective: 'right-oblique',
      }],
      location: null,
      climateData: null,
      sceneAnalysis: null,
      preferences: null,
      selectedConcept: null,
      identifiedPlants: [],
      recommendations: [recommendation],
      perspectiveCalibration: {
        source: 'manual',
        semantic: 'back-left-back-right-front-right-front-left',
        points: [{ x: 48, y: 30 }, { x: 88, y: 34 }, { x: 68, y: 86 }, { x: 8, y: 78 }],
      },
    } satisfies GardenPreviewRequest;
    const plan = buildGardenRenderPlan(request);
    expect(plan.perspective).toMatchObject({ photoPerspective: 'right-oblique', layoutIntent: 'diagonal-layered' });
    expect(plan.items[0]).toMatchObject({ groundX: 35, groundY: 58, layoutIntent: 'diagonal-layered' });
  });
});
