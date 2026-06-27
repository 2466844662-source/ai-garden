import { describe, expect, it } from 'vitest';
import { buildTrustedPrompt } from './prompt';
import type { GardenRenderPlan } from '@/types';
import { buildGardenImageEditPrompt } from '@/lib/stability';

const plan: GardenRenderPlan = {
  allowedPlantIds: ['lavender'],
  maskRequired: true,
  constraints: ['Use only plants listed in this render plan.'],
  items: [{
    code: 'A', plantId: 'lavender', commonName: 'Lavender', scientificName: 'Lavandula', quantity: 3,
    layer: 'background', x: 0, y: 20, spacingCm: [45, 60], matureSpreadCm: [45, 60],
    waterNeeds: 'low', sunNeeds: 'full', colors: ['purple'], row: 'back', plantingPattern: 'group', visualScale: 'compact',
  }],
};

describe('trusted prompt', () => {
  it('preserves legacy behavior when no context is supplied', () => {
    expect(buildTrustedPrompt(plan)).toContain('position 0% from left and 20% from top of planting area');
  });

  it('includes project context and unambiguous full-image placement', () => {
    const prompt = buildTrustedPrompt(plan, {
      imageSize: { width: 1600, height: 900 },
      sceneAnalysis: { spaceType: 'yard', lightLevel: 'full', existingFeatures: ['fence'], designNotes: 'Keep\u0000 calm' },
      climateData: { zone: '9b', zoneLabel: 'USDA 9b', avgTemp: 20, humidity: 50, weather: 'sunny' },
      preferences: { purpose: 'relax', style: 'mediterranean', maintenance: 'low', budget: 'medium', preserveExisting: 'replace', colors: ['purple'], plantMood: ['soft'], avoid: [], extraNotes: '' },
    });
    expect(prompt).toContain('back-left of the full source image');
    expect(prompt).toContain('anchored at (0%, 20%)');
    expect(prompt).toContain('California climate zone USDA 9b');
    expect(prompt).not.toContain('sunny');
    expect(prompt).not.toContain('\u0000');
    expect(prompt.length).toBeLessThanOrEqual(6000);
  });

  it('explains oblique ground-plane depth when perspective metadata exists', () => {
    const prompt = buildTrustedPrompt({
      ...plan,
      perspective: {
        photoPerspective: 'right-oblique',
        layoutIntent: 'diagonal-layered',
        nearEdge: [{ x: 8, y: 78 }, { x: 68, y: 86 }],
        farEdge: [{ x: 48, y: 30 }, { x: 88, y: 34 }],
      },
      items: [{ ...plan.items[0], groundX: 35, groundY: 58, layoutIntent: 'diagonal-layered' }],
    }, {
      imageSize: { width: 1600, height: 900 },
      sceneAnalysis: null,
      climateData: null,
      preferences: null,
    });
    expect(prompt).toContain('right-oblique');
    expect(prompt).toContain('do not straighten');
    expect(prompt).toContain('Do not interpret screen y alone as depth');
    expect(prompt).toContain('Ground-plane position (35%, 58%)');
  });

  it('keeps preview image-edit prompt aligned with trusted oblique perspective semantics', () => {
    const prompt = buildGardenImageEditPrompt({
      photoPreview: 'data:image/png;base64,x',
      maskImage: 'data:image/png;base64,y',
      confirmedPlacements: [{
        code: 'A',
        plantId: 'lavender',
        label: 'Lavender',
        x: 42,
        y: 63,
        labelX: 48,
        labelY: 68,
        layer: 'mid',
        quantity: 3,
        spacingCm: [45, 60],
        reason: 'Good.',
        groundX: 35,
        groundY: 58,
        layoutIntent: 'diagonal-layered',
        photoPerspective: 'right-oblique',
      }],
      perspectiveCalibration: {
        source: 'manual',
        semantic: 'back-left-back-right-front-right-front-left',
        points: [{ x: 48, y: 30 }, { x: 88, y: 34 }, { x: 68, y: 86 }, { x: 8, y: 78 }],
      },
      location: null,
      climateData: null,
      sceneAnalysis: null,
      preferences: null,
      selectedConcept: null,
      identifiedPlants: [],
      recommendations: [{
        id: 'lavender-rec',
        reason: 'Fits.',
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
          description: 'Flower.',
          careTips: 'Trim.',
          layoutRole: 'mid',
          spacingCm: [45, 60],
          matureSpreadCm: [45, 60],
        },
      }],
    });
    expect(prompt).toContain('right-oblique');
    expect(prompt).toContain('Near/front edge');
    expect(prompt).toContain('far/back edge');
    expect(prompt).toContain('Do not use screen y alone as depth');
    expect(prompt).not.toContain('background plants toward the rear');
    expect(prompt.length).toBeLessThanOrEqual(3600);
  });
});
