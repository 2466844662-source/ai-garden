import type { ClimateData, GardenRenderPlan, PreferenceAnswers, SceneAnalysis } from '@/types';
import { renderPlanPromptLines } from '@/lib/render-plan';

export const LEGACY_PROMPT_VERSION = 'v1.0';
export const PROMPT_VERSION = 'v1.1';

export interface PromptContext {
  sceneAnalysis?: SceneAnalysis | null;
  climateData?: ClimateData | null;
  preferences?: PreferenceAnswers | null;
  imageSize: { width: number; height: number };
}

function clean(value: string, maxLength = 300) {
  return value.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

function legacyPrompt(plan: GardenRenderPlan) {
  const legacyPlantLines = plan.items.map((item) => {
    const season = item.seasonCue ? ` Seasonal cue: ${item.seasonCue}` : '';
    return `${item.code}: ${item.quantity}x ${item.commonName} (${item.scientificName}), layer ${item.layer}, position ${item.x}% from left and ${item.y}% from top of planting area, spacing ${item.spacingCm[0]}-${item.spacingCm[1]} cm, mature spread ${item.matureSpreadCm[0]}-${item.matureSpreadCm[1]} cm, ${item.waterNeeds} water, ${item.sunNeeds} sun, colors ${item.colors.join('/')}.${season}`;
  });
  return [
    'Photorealistically edit only the transparent masked planting area of the source garden photo.',
    'Preserve the camera, perspective, buildings, paths, fences, doors, windows, utilities, furniture, lighting, and every unmasked pixel.',
    'Use only the plant species and placements below. Do not add text, labels, arrows, borders, water, structures, decor, or new hardscape.',
    ...legacyPlantLines,
    ...plan.constraints,
  ].join('\n');
}

function contextualLines(context: PromptContext) {
  const lines: string[] = [];
  const scene = context.sceneAnalysis;
  if (scene) {
    lines.push(`Scene facts: ${scene.spaceType} with ${scene.lightLevel} light.`);
    if (Array.isArray(scene.existingFeatures) && scene.existingFeatures.length) lines.push(`Existing fixed features to preserve: ${scene.existingFeatures.map((item) => clean(item, 80)).join(', ')}.`);
    if (scene.designNotes) lines.push(`Relevant site note: ${clean(scene.designNotes)}.`);
  }
  const climate = context.climateData;
  if (climate?.zone || climate?.zoneLabel) lines.push(`Planting context: California climate zone ${clean(climate.zoneLabel || climate.zone, 100)}. Do not infer a season from current weather.`);
  const preferences = context.preferences;
  if (preferences) {
    const styles = [preferences.style, ...(Array.isArray(preferences.plantMood) ? preferences.plantMood : [])].filter(Boolean).map((item) => clean(item, 60));
    if (styles.length) lines.push(`Design character: ${styles.join(', ')}.`);
    if (Array.isArray(preferences.colors) && preferences.colors.length) lines.push(`Preferred planting colors: ${preferences.colors.map((item) => clean(item, 40)).join(', ')}.`);
    if (preferences.preserveExisting !== 'replace') lines.push('Retain the existing mature plants selected by the user.');
    if (Array.isArray(preferences.avoid) && preferences.avoid.length) lines.push(`Avoid: ${preferences.avoid.map((item) => clean(item, 50)).join(', ')}.`);
  }
  return lines;
}

function perspectiveLines(plan: GardenRenderPlan) {
  if (!plan.perspective) return [
    'Spatial planting plan. Coordinates are percentages of the full source image with the top-left as origin; smaller y is farther/back and larger y is nearer/front:',
  ];
  const near = plan.perspective.nearEdge;
  const far = plan.perspective.farEdge;
  return [
    `The source photo perspective is ${plan.perspective.photoPerspective}; keep the original oblique camera view and do not straighten, rotate, or convert the scene to top-down.`,
    `Calibrated ground plane: near/front edge runs from (${Math.round(near[0].x)}%, ${Math.round(near[0].y)}%) to (${Math.round(near[1].x)}%, ${Math.round(near[1].y)}%); far/back edge runs from (${Math.round(far[0].x)}%, ${Math.round(far[0].y)}%) to (${Math.round(far[1].x)}%, ${Math.round(far[1].y)}%).`,
    `Use ${plan.perspective.layoutIntent} composition. Front-row plants belong near the near/front edge; back-row plants belong near the far/back edge; middle-row plants sit between them. Do not interpret screen y alone as depth.`,
    'Plant anchors below are original photo coordinates; ground-plane coordinates describe real planting depth after perspective calibration:',
  ];
}

function fitPrompt(sections: string[], maxLength = 6000) {
  const result: string[] = [];
  let length = 0;
  for (const section of sections) {
    if (!section) continue;
    const remaining = maxLength - length - (result.length ? 1 : 0);
    if (remaining <= 0) break;
    const value = section.slice(0, remaining);
    result.push(value);
    length += value.length + (result.length > 1 ? 1 : 0);
  }
  return result.join('\n');
}

export function buildTrustedPrompt(plan: GardenRenderPlan, context?: PromptContext) {
  if (!context) return legacyPrompt(plan);
  const plantLines = renderPlanPromptLines(plan);
  return fitPrompt([
    'Act as a professional garden visualization editor. Create a photorealistic installed-after-planting reference in the source photograph.',
    `Edit only the transparent masked region of the ${context.imageSize.width}x${context.imageSize.height} source image. Preserve every unmasked pixel exactly.`,
    'Keep the original camera position, lens perspective, ground plane, buildings, paths, fences, doors, windows, utilities, furniture, exposure, color temperature, and existing shadow direction.',
    ...contextualLines(context),
    ...perspectiveLines(plan),
    ...plantLines,
    ...plan.constraints,
    'Plants must be naturally rooted in visible soil or mulch and follow ground-plane perspective. Distant plants must appear smaller than comparable foreground plants. Keep plausible gaps for recent planting.',
    'Do not make planting rows horizontal unless they are horizontal in the source photo. Preserve the diagonal bed direction in oblique photos.',
    'Do not add or remove plant species, structures, hardscape, furniture, water, lighting fixtures, decorations, people, animals, text, labels, arrows, borders, UI, or comparison panels.',
  ]);
}
