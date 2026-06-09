import type { GardenPreviewRequest } from '@/types';
import { seasonMeta } from '@/lib/seasons';
import { getPlantSeasonalPrompt } from '@/lib/plants';

const STABILITY_URL =
  'https://api.stability.ai/v1/generation/stable-diffusion-3.5-flash/text-to-image';
const API_KEY = process.env.STABILITY_API_KEY;

export type StabilityStatus = 'idle' | 'loading' | 'success' | 'error';

export function isStabilityConfigured(): boolean {
  return Boolean(API_KEY && API_KEY !== 'your_stability_api_key_here');
}

export async function generateGardenImage(
  prompt: string
): Promise<string | null> {
  if (!isStabilityConfigured()) {
    // No API key configured - return placeholder in dev mode
    console.warn(
      'Stability AI API key not configured. Using placeholder.'
    );
    return null;
  }

  try {
    const headers = {
      Authorization: `Bearer ${API_KEY}`,
      'Content-Type': 'application/json',
    };

    const body = JSON.stringify({
      prompt,
      output_format: 'png',
      aspect_ratio: '1:1',
    });

    const response = await fetch(STABILITY_URL, {
      method: 'POST',
      headers,
      body,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Image generation failed');
    }

    const result = await response.json();
    return result.artifacts?.[0]?.base64 || null;
  } catch (error) {
    console.error('Stability AI error:', error);
    return null;
  }
}

export function buildGardenPrompt(data: {
  existingPlants: string[];
  recommendations: string[];
  colorPalette: string[];
  location: string;
}): string {
  return (
    `A beautiful California garden design, ${data.location} style. ` +
    `Existing plants: ${data.existingPlants.join(', ')}. ` +
    `Including: ${data.recommendations.join(', ')}. ` +
    `Color scheme: ${data.colorPalette.join(', ')} tones. ` +
    `Professional garden design, photorealistic, natural lighting, high quality`
  );
}

function listOrFallback(values: Array<string | undefined>, fallback: string): string {
  const compact = values.filter(Boolean) as string[];
  return compact.length ? compact.join(', ') : fallback;
}

export function buildGardenPreviewPrompt(brief: GardenPreviewRequest): string {
  const selectedPlantIds = new Set(brief.selectedConcept?.plantIds || []);
  const conceptPlants = brief.recommendations
    .filter((rec) => selectedPlantIds.size === 0 || selectedPlantIds.has(rec.plant.id))
    .slice(0, 7);
  const fallbackPlants = brief.recommendations.slice(0, 7);
  const plants = conceptPlants.length ? conceptPlants : fallbackPlants;
  const existingPlants = brief.identifiedPlants
    .filter((plant) => plant.selected)
    .map((plant) => `${plant.commonName} (${plant.scientificName})`);
  const preferredStyle = brief.selectedConcept?.style || brief.preferences?.style || 'natural residential garden';
  const palette = brief.selectedConcept?.palette.length
    ? brief.selectedConcept.palette
    : brief.preferences?.colors || [];
  const location = brief.location
    ? `${brief.location.cityName}, ZIP ${brief.location.zipCode}, lat ${brief.location.coordinates.lat.toFixed(2)}, lon ${brief.location.coordinates.lon.toFixed(2)}`
    : 'unspecified residential location';
  const climate = brief.climateData
    ? `${brief.climateData.zoneLabel} (${brief.climateData.zone}), ${Math.round(brief.climateData.avgTemp)}F, ${brief.climateData.humidity}% humidity, current weather ${brief.climateData.weather}`
    : 'climate-aware planting';
  const feedback = brief.feedback
    ? `Revision feedback: rating ${brief.feedback.rating}; adjust for ${listOrFallback(brief.feedback.reasons, 'general refinement')}; notes: ${brief.feedback.notes || 'none'}.`
    : 'First concept version.';
  const seasonPrompt = brief.season ? seasonMeta[brief.season].prompt : 'All-season hero version: balanced garden design at its most appealing moment.';
  const plantDetails = plants.map((rec) => {
    const plant = rec.plant;
    const seasonalCue = brief.season ? ` ${getPlantSeasonalPrompt(plant, brief.season)}` : '';
    return `${plant.commonName} (${plant.scientificName}), ${plant.type}, ${plant.waterNeeds} water, ${plant.sunNeeds} sun, colors ${plant.color.join('/')}.${seasonalCue}`;
  });

  return [
    'Create a photorealistic garden design effect image for a real residential outdoor space.',
    `User context: ${brief.user ? 'signed-in homeowner garden design session' : 'guest homeowner garden design session'}.`,
    `Location and geography: ${location}.`,
    `Weather and climate: ${climate}.`,
    brief.sceneAnalysis
      ? `Existing scene: ${brief.sceneAnalysis.spaceType}, ${brief.sceneAnalysis.lightLevel} light, features ${listOrFallback(brief.sceneAnalysis.existingFeatures, 'open planting area')}. ${brief.sceneAnalysis.designNotes}`
      : 'Existing scene: residential garden, keep practical circulation and believable planting beds.',
    `Garden style: ${preferredStyle}. Purpose: ${brief.preferences?.purpose || 'beautiful functional outdoor space'}.`,
    `Maintenance target: ${brief.selectedConcept?.maintenance || brief.preferences?.maintenance || 'low to medium'}. Budget level: ${brief.preferences?.budget || 'medium'}. Water use: ${brief.selectedConcept?.waterUse || 'climate appropriate'}.`,
    `Color palette: ${listOrFallback(palette, 'layered greens with soft seasonal color')}. Plant mood: ${listOrFallback(brief.preferences?.plantMood || [], 'natural layered texture')}.`,
    `Avoid: ${listOrFallback(brief.preferences?.avoid || [], 'no clutter, no impractical exotic planting')}. Extra notes: ${brief.preferences?.extraNotes || 'none'}.`,
    `Preserve or work around existing plants: ${listOrFallback(existingPlants, 'no confirmed existing plants')}.`,
    `Use these recommended plants prominently: ${listOrFallback(plantDetails, 'climate-appropriate shrubs, flowers, herbs, grasses, and small trees')}.`,
    brief.selectedConcept
      ? `Selected design concept: ${brief.selectedConcept.name}. ${brief.selectedConcept.description}`
      : 'Selected design concept: balanced garden plan.',
    seasonPrompt,
    feedback,
    'Composition: wide-angle eye-level garden visualization, clear foreground path or planting edge, layered midground planting, realistic soil/mulch/hardscape, natural daylight.',
    'Quality constraints: photorealistic, coherent scale, botanically plausible, no labels, no watermark, no people, no floating UI, no text in image.',
  ].join(' ');
}

export function buildGardenImageEditPrompt(brief: GardenPreviewRequest): string {
  const basePrompt = buildGardenPreviewPrompt(brief);
  return [
    'Edit the uploaded garden photo directly. Preserve the original camera angle, house, walls, fence, path, hardscape, shadows, and overall perspective.',
    'Only improve the planting areas: add realistic climate-appropriate plant groups, mulch, edging, and subtle lighting where plausible.',
    'Do not replace the whole scene. Do not invent a different property. Keep the before/after comparison recognizable.',
    'No text, labels, UI, arrows, diagrams, people, watermark, or fantasy elements in the image.',
    basePrompt,
  ].join(' ');
}
