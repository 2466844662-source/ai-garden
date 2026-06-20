import type { GardenPreviewRequest } from '@/types';
import { seasonMeta } from '@/lib/seasons';
import { buildGardenRenderPlan, renderPlanPromptLines } from '@/lib/render-plan';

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
  const renderPlan = buildGardenRenderPlan(brief);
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
  const plantDetails = renderPlanPromptLines(renderPlan);

  return [
    'Create one clean low-confidence concept reference image for a real residential outdoor space.',
    'This is a fallback concept render, not the final install reference. It must still follow the planting plan below and must not invent extra plants.',
    'The output must be a single camera photo only. Do not create a collage, split-screen, design board, poster, diagram, plan view, mood board, table, checklist, legend, plant label sheet, or before/after comparison.',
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
    'Render plan constraints: use only the plants listed below; do not add species, trees, lawn shapes, flowers, pots, furniture, or hardscape that are not requested.',
    `Allowed planting plan: ${listOrFallback(plantDetails, 'no render plan items available')}.`,
    brief.selectedConcept
      ? `Selected design concept: ${brief.selectedConcept.name}. ${brief.selectedConcept.description}`
      : 'Selected design concept: balanced garden plan.',
    seasonPrompt,
    feedback,
    'Composition: eye-level garden visualization from one camera angle, clear foreground path or planting edge, layered midground planting based on the A/B/C placement plan, realistic soil/mulch/hardscape, natural daylight.',
    'Quality constraints: photorealistic, coherent scale, botanically plausible, no labels, no signs, no watermark, no people, no floating UI, no text, no Chinese characters, no English words, no arrows, no colored markers, no letter labels, no infographic elements in image.',
  ].join(' ');
}

export function buildGardenImageEditPrompt(brief: GardenPreviewRequest): string {
  const renderPlan = buildGardenRenderPlan(brief);
  const style = brief.selectedConcept?.style || brief.preferences?.style || 'natural low-maintenance garden';
  const palette = brief.selectedConcept?.palette?.slice(0, 3).join(', ') || brief.preferences?.colors?.slice(0, 3).join(', ') || 'green, purple, white';
  const planLines = renderPlanPromptLines(renderPlan);

  return [
    'Edit this uploaded residential garden photo directly to create a realistic after-planting reference image.',
    'This must look like the user actually installed the specified plants from the real plant database, not a fantasy garden or free creative redesign.',
    'Keep the house, siding, windows, door, fence, path, shadows, camera angle, and perspective unchanged.',
    'Only change the user-painted mask area: lawn, bare soil, or planting bed. Leave every unmasked pixel as close to the source photo as possible.',
    'Do not add any plant species that are not listed in the render plan. Do not add extra trees, pots, furniture, water features, lights, paths, walls, labels, or decorations.',
    `Garden style is ${style}, but the style must be subordinate to this exact planting plan.`,
    `Render plan, by placement code: ${listOrFallback(planLines, 'no render plan items available')}.`,
    'Respect each placement code as a spatial guide: background plants toward the rear, focal/main plants in the middle, edge and groundcover plants near the foreground or path edge.',
    'Respect quantities, natural mature spread, and spacing; avoid impossible plant density and avoid oversized blooms.',
    `Use a restrained ${palette} palette. Keep scale natural and photorealistic.`,
    'Use realistic mulch or soil around the planted area where appropriate, with believable shadows and plant scale.',
    'Do not repaint the building. Do not create mosaic, vertical stripes, texture artifacts, text, labels, arrows, UI, people, collage, split screen, or before/after layout.',
  ].join(' ');
}
