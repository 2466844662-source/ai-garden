import type { Season } from '@/types';

export const seasons: Season[] = ['spring', 'summer', 'fall', 'winter'];

export const seasonMeta: Record<Season, { label: string; cue: string; prompt: string }> = {
  spring: {
    label: 'Spring',
    cue: 'fresh growth, early flowers, clear green layers',
    prompt:
      'Spring version: fresh new growth, early flowers, clean green layers, young foliage, bright but gentle daylight, renewed planting beds.',
  },
  summer: {
    label: 'Summer',
    cue: 'full bloom, dense planting, heat-resilient texture',
    prompt:
      'Summer version: full bloom, dense mature planting, heat-resilient foliage, vivid color, warm sunlight, lush but water-wise garden structure.',
  },
  fall: {
    label: 'Fall',
    cue: 'warm tones, seed heads, late-season structure',
    prompt:
      'Fall version: warm seasonal color, seed heads, ornamental grasses, late flowers, softer golden light, visible post-bloom structure.',
  },
  winter: {
    label: 'Winter',
    cue: 'evergreen bones, branches, quiet low-care form',
    prompt:
      'Winter version: evergreen structure, architectural branches, quiet low-maintenance planting, visible garden bones, cool natural daylight.',
  },
};
