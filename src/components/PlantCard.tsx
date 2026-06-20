'use client';

import Image from 'next/image';
import { IconGlyph } from '@/components/EditorialUI';
import { PlantMatchMeter } from '@/components/GardenStudioVisuals';
import { useLang, useT } from '@/lib/i18n';
import { formatPlantSpacing, getPlantDisplayCopy } from '@/lib/plant-display';
import type { IdentifiedPlant, PlantRecommendation } from '@/types';

interface PlantCardProps {
  plant: IdentifiedPlant | PlantRecommendation['plant'];
  showScore?: boolean;
  selected?: boolean;
  onToggle?: () => void;
  type?: 'identification' | 'recommendation';
}

export default function PlantCard({
  plant,
  showScore = true,
  selected,
  onToggle,
  type = 'identification',
}: PlantCardProps) {
  const t = useT();
  const [lang] = useLang();
  const score = 'score' in plant ? plant.score : undefined;
  const display = 'waterNeeds' in plant ? getPlantDisplayCopy(plant, lang) : null;
  const commonName = display?.name || plant.commonName;
  const secondaryName = display?.secondaryName;
  const scientificName = plant.scientificName;
  const valueLabel = (value: string) => {
    const labels: Record<string, string> = {
      low: t.values.low,
      medium: t.values.medium,
      high: t.values.high,
      'not-sure': t.values.notSure,
      full: t.values.full,
      partial: t.values.partial,
      border: t.values.border,
      container: t.values.container,
      'focal-point': t.values.focalPoint,
      fragrance: t.values.fragrance,
      groundcover: t.values.groundcover,
      hedge: t.values.hedge,
      pollinator: t.values.pollinator,
      privacy: t.values.privacy,
      shade: t.values.shade,
      structure: t.values.structure,
    };
    return labels[value] || value;
  };

  return (
    <div
      className={`
        surface-card relative flex items-start gap-4 overflow-hidden p-4 transition-colors duration-200 hover:border-app-primary/[0.35] hover:bg-white
        ${
          selected
            ? 'border-app-primary bg-app-primary/[0.08] ring-2 ring-app-primary/15'
            : selected === false
            ? 'opacity-70'
            : 'hover:border-app-primary/40'
        }
      `}
    >
      {selected && <div className="absolute inset-y-0 left-0 w-1 bg-app-primary" />}
      {/* Plant image placeholder */}
      <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-app-border/[0.10] bg-app-border/[0.04] sm:h-20 sm:w-20">
        {plant.imageUrl ? (
          <Image
            src={plant.imageUrl}
            alt={commonName}
            width={80}
            height={80}
            unoptimized
            className="w-full h-full object-cover"
          />
        ) : (
          <IconGlyph name="leaf" className="h-8 w-8 text-garden-600" />
        )}
      </div>

      {/* Plant info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h4 className="truncate font-semibold text-app-text">
              {commonName}
            </h4>
            {secondaryName && (
              <p className="text-sm text-app-muted">{secondaryName}</p>
            )}
            <p className="text-xs italic text-app-muted">{scientificName}</p>
          </div>
          {showScore && score !== undefined && (
            <PlantMatchMeter score={score} />
          )}
        </div>

        {type === 'recommendation' && display?.description && (
          <p className="mt-1 line-clamp-2 text-sm text-app-muted">
            {display.description}
          </p>
        )}
        {type === 'recommendation' && display?.careTips && (
          <p className="mt-1 line-clamp-2 text-xs font-medium text-app-muted">
            {display.careTips}
          </p>
        )}
        {type === 'recommendation' && 'waterNeeds' in plant && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="rounded-full bg-blue-500/[0.08] px-2 py-1 text-[11px] font-bold text-blue-700">{valueLabel(plant.waterNeeds)} {t.values.water}</span>
            <span className="rounded-full bg-amber-500/[0.08] px-2 py-1 text-[11px] font-bold text-amber-700">{valueLabel(plant.sunNeeds)} {t.values.sun}</span>
            <span className="rounded-full bg-fuchsia-500/[0.08] px-2 py-1 text-[11px] font-bold text-fuchsia-700">{plant.height}</span>
            {plant.spacingCm && (
              <span className="rounded-full bg-app-primary/[0.15] px-2 py-1 text-[11px] font-bold text-app-primary">{formatPlantSpacing(plant.spacingCm, lang)}</span>
            )}
            {plant.evergreen && (
              <span className="rounded-full bg-app-primary/[0.15] px-2 py-1 text-[11px] font-bold text-app-primary">{t.values.evergreen}</span>
            )}
            {plant.useCases?.slice(0, 2).map((useCase) => (
              <span key={useCase} className="rounded-full bg-app-border/10 px-2 py-1 text-[11px] font-bold text-app-muted">{valueLabel(useCase)}</span>
            ))}
          </div>
        )}
      </div>

      {/* Selection checkbox */}
      {onToggle && selected !== undefined && (
        <button
          onClick={onToggle}
          aria-pressed={selected}
          aria-label={`${selected ? 'Deselect' : 'Select'} ${commonName}`}
          className={`
            flex min-h-11 min-w-11 flex-shrink-0 items-center justify-center rounded-full border-2 transition-all duration-200 active:scale-95
            ${
              selected
                ? 'border-app-primary bg-app-primary text-app-primary-contrast'
                : 'border-app-border/25 text-app-muted hover:border-app-primary'
            }
          `}
        >
          {selected && (
              <IconGlyph name="check" className="h-3.5 w-3.5" />
          )}
        </button>
      )}
    </div>
  );
}
