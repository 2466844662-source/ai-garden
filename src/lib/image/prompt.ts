import type { GardenRenderPlan } from '@/types';
import { renderPlanPromptLines } from '@/lib/render-plan';

export const PROMPT_VERSION = 'v1.0';
export function buildTrustedPrompt(plan: GardenRenderPlan) {
  return [
    'Photorealistically edit only the transparent masked planting area of the source garden photo.',
    'Preserve the camera, perspective, buildings, paths, fences, doors, windows, utilities, furniture, lighting, and every unmasked pixel.',
    'Use only the plant species and placements below. Do not add text, labels, arrows, borders, water, structures, decor, or new hardscape.',
    ...renderPlanPromptLines(plan),
    ...plan.constraints,
  ].join('\n');
}
