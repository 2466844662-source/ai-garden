'use client';

import Image from 'next/image';
import { buildGardenDesignBoard } from '@/lib/board';
import { enrichPlant } from '@/lib/plants';
import { seasons } from '@/lib/seasons';
import { useLang, useT } from '@/lib/i18n';
import type {
  ClimateData,
  DesignConcept,
  PlantRecommendation,
  PreferenceAnswers,
  SeasonalPreviewVersion,
} from '@/types';

interface GardenDesignBoardProps {
  imageUrl?: string | null;
  photoUrl?: string | null;
  recommendations: PlantRecommendation[];
  selectedConcept?: DesignConcept | null;
  climateData: ClimateData;
  preferences?: PreferenceAnswers | null;
  seasonalVersions: SeasonalPreviewVersion[];
}

const fallbackSeasonGradient: Record<string, string> = {
  spring: 'linear-gradient(135deg, #dcfce7 0%, #f9a8d4 52%, #22c55e 100%)',
  summer: 'linear-gradient(135deg, #fef3c7 0%, #86efac 52%, #15803d 100%)',
  fall: 'linear-gradient(135deg, #ffedd5 0%, #fed7aa 42%, #b45309 100%)',
  winter: 'linear-gradient(135deg, #e0f2fe 0%, #e2e8f0 52%, #166534 100%)',
};

function displayPlantName(name?: string, fallback?: string) {
  return name || fallback || '';
}

export default function GardenDesignBoard({
  imageUrl,
  photoUrl,
  recommendations,
  selectedConcept,
  climateData,
  preferences,
  seasonalVersions,
}: GardenDesignBoardProps) {
  const t = useT();
  const [lang] = useLang();
  const board = buildGardenDesignBoard({ recommendations, selectedConcept, climateData, preferences });
  const plantById = new Map(recommendations.map((rec) => [rec.plant.id, enrichPlant(rec.plant)]));
  const placements = board.placements
    .map((placement) => ({ placement, plant: plantById.get(placement.plantId) }))
    .filter((item): item is { placement: typeof board.placements[number]; plant: ReturnType<typeof enrichPlant> } => Boolean(item.plant));
  const heroImage = imageUrl || photoUrl;
  const lowWaterCount = placements.filter(({ plant }) => plant.waterNeeds === 'low').length;
  const evergreenCount = placements.filter(({ plant }) => plant.evergreen).length;
  const palette = selectedConcept?.palette?.join(' / ') || preferences?.colors.join(' / ') || 'green / seasonal color';
  const keyPoints = lang === 'zh'
    ? [
        '层次从背景高植到中层主花，再到路径边缘的低矮地被，形成清晰的前中后关系。',
        `${placements.length} 种推荐植物中有 ${lowWaterCount} 种为低需水植物，更适合当前气候条件。`,
        `整体色彩以 ${palette} 为主线，植物组团之间保留呼吸感，避免拥挤。`,
        `${evergreenCount} 种常绿或结构型植物可在非盛花季保持花坛轮廓。`,
      ]
    : board.keyPoints;
  const tips = lang === 'zh'
    ? [
        '同一种植物尽量成组重复种植，不要零散单株摆放。',
        '种植时让根冠略高于覆盖物，避免把茎部埋得过深。',
        '新种植阶段深浇定根，稳定后逐步降低低需水植物的浇水频率。',
        '花后及时修剪残花，轻剪可促进新芽和下一轮开花。',
      ]
    : board.tips;

  return (
    <section className="liquid-glass overflow-hidden rounded-[2rem]">
      <div className="border-b border-white/10 px-5 py-5 sm:px-6">
        <h2 className="text-2xl font-semibold tracking-tight text-app-text sm:text-3xl">{t.board.title}</h2>
        <p className="mt-1 text-sm font-medium text-app-muted">{t.board.subtitle}</p>
      </div>

      <div className="relative aspect-[16/10] min-h-[320px] overflow-hidden bg-[linear-gradient(135deg,rgb(9_18_30),rgb(23_48_49),rgb(8_14_24))]">
        {heroImage ? (
          <Image src={heroImage} alt={t.board.annotatedPreview} fill unoptimized className="object-cover" />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-[#f5f5f7] via-white to-[#e8f2ec]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/[0.15] via-transparent to-transparent" />
        <div className="absolute left-4 top-4 rounded-full border border-white/20 bg-black/[0.35] px-4 py-2 text-sm font-semibold text-white backdrop-blur-md">
          {t.board.annotatedPreview}
        </div>
        {placements.map(({ placement, plant }) => (
          <div key={placement.code} className="absolute" style={{ left: `${placement.labelX}%`, top: `${placement.labelY}%` }}>
            <div className="relative">
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold shadow-apple-sm"
                style={{ backgroundColor: placement.labelColor, color: placement.role === 'groundcover' ? '#14352b' : '#ffffff' }}
              >
                {placement.code} {displayPlantName(plant.displayNameZh, plant.commonName)}
              </span>
              <span
                className="absolute left-1/2 top-full h-16 w-px origin-top bg-white/90 shadow-[0_0_8px_rgb(0_0_0_/_0.35)]"
                style={{
                  transform: `rotate(${placement.x > placement.labelX ? 20 : -20}deg)`,
                }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 p-4 lg:grid-cols-[1.1fr_.72fr_1.6fr]">
        <TopDownLayoutMap placements={placements} />
        <PlantLegendTable placements={placements} />
        <SeasonReferenceStrip seasonalVersions={seasonalVersions} />
      </div>

      <div className="grid gap-4 px-4 pb-5 lg:grid-cols-[1fr_1.35fr]">
        <DesignNotesPanel title={t.board.keySummary} items={keyPoints} />
        <div className="grid gap-4 lg:grid-cols-[.8fr_1.2fr]">
          <DesignNotesPanel title={t.board.tips} items={tips} />
          <SpacingReference placements={placements} />
        </div>
      </div>
    </section>
  );
}

function TopDownLayoutMap({
  placements,
}: {
  placements: Array<{ placement: ReturnType<typeof buildGardenDesignBoard>['placements'][number]; plant: ReturnType<typeof enrichPlant> }>;
}) {
  const t = useT();

  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.08] p-4 backdrop-blur-xl">
      <h3 className="mb-3 text-base font-semibold text-app-text">{t.board.layoutMap}</h3>
      <div className="relative aspect-[5/3] overflow-hidden rounded-2xl border border-white/10 bg-[linear-gradient(135deg,rgb(12_22_32),rgb(23_48_49))]">
        <div className="absolute left-0 right-0 top-0 h-11 bg-white/10 text-center text-xs font-bold leading-10 text-app-muted">{t.board.house}</div>
        <div className="absolute inset-x-[6%] bottom-[4%] h-[30%] rounded-t-[100%] bg-white/[0.15] text-center text-sm font-bold leading-[5rem] text-app-muted">{t.board.path}</div>
        <div className="absolute bottom-[18%] left-[5%] right-[5%] top-[21%] rounded-b-[45%] rounded-t-[18%] bg-[radial-gradient(circle_at_30%_35%,#bbf7d0,transparent_8rem),radial-gradient(circle_at_70%_45%,#f9a8d4,transparent_7rem),linear-gradient(135deg,#476b2f,#8eb55d)] opacity-95" />
        {placements.map(({ placement }) => (
          <span
            key={placement.code}
            className="absolute flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white text-sm font-semibold shadow-apple-sm"
            style={{ left: `${placement.x}%`, top: `${placement.y}%`, backgroundColor: placement.labelColor, color: placement.role === 'groundcover' ? '#14352b' : '#fff' }}
          >
            {placement.code}
          </span>
        ))}
      </div>
    </div>
  );
}

function PlantLegendTable({
  placements,
}: {
  placements: Array<{ placement: ReturnType<typeof buildGardenDesignBoard>['placements'][number]; plant: ReturnType<typeof enrichPlant> }>;
}) {
  const t = useT();

  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.08] p-4 backdrop-blur-xl">
      <h3 className="mb-3 text-base font-semibold text-app-text">{t.board.plantList}</h3>
      <div className="overflow-hidden rounded-xl border border-app-border/10">
        {placements.map(({ placement, plant }) => (
          <div key={placement.code} className="grid grid-cols-[2rem_1fr_1fr] border-b border-white/10 bg-white/[0.08] text-xs last:border-b-0">
            <span className="flex items-center justify-center font-black" style={{ color: placement.labelColor }}>{placement.code}</span>
            <span className="px-2 py-2 font-bold text-app-text">{plant.displayNameZh}</span>
            <span className="px-2 py-2 text-app-muted">{plant.displayNameEn}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function SeasonReferenceStrip({ seasonalVersions }: { seasonalVersions: SeasonalPreviewVersion[] }) {
  const t = useT();

  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.08] p-4 backdrop-blur-xl">
      <h3 className="mb-3 text-base font-semibold text-app-text">{t.board.seasonReference}</h3>
      <div className="grid grid-cols-4 gap-2">
        {seasons.map((season) => {
          const version = seasonalVersions.find((item) => item.season === season);
          return (
            <div key={season} className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.08]">
              <div className="relative aspect-[3/4] bg-garden-100" style={{ background: version ? undefined : fallbackSeasonGradient[season] }}>
                {version && <Image src={version.imageUrl} alt={t.preview.seasons[season].label} fill unoptimized className="object-cover" />}
                <span className="absolute bottom-2 left-2 rounded-full border border-white/20 bg-black/[0.35] px-2 py-1 text-xs font-semibold text-white backdrop-blur-md">{t.preview.seasons[season].label}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SpacingReference({
  placements,
}: {
  placements: Array<{ placement: ReturnType<typeof buildGardenDesignBoard>['placements'][number]; plant: ReturnType<typeof enrichPlant> }>;
}) {
  const t = useT();

  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.08] p-4 backdrop-blur-xl">
      <h3 className="mb-3 text-base font-semibold text-app-text">{t.board.spacingReference}</h3>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
        {placements.map(({ placement, plant }) => (
          <div key={placement.code} className="rounded-xl border border-white/10 bg-white/[0.08] p-2 text-center">
            <span className="mx-auto flex h-7 w-7 items-center justify-center rounded-full text-xs font-black text-white" style={{ backgroundColor: placement.labelColor }}>
              {placement.code}
            </span>
            <p className="mt-1 truncate text-[11px] font-bold text-app-text">{plant.displayNameZh}</p>
            <p className="text-[10px] font-semibold text-app-muted">{placement.spacingCm[0]}-{placement.spacingCm[1]}cm</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function DesignNotesPanel({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.08] p-4 backdrop-blur-xl">
      <h3 className="mb-3 text-base font-semibold text-app-text">{title}</h3>
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item} className="flex gap-2 text-sm leading-6 text-app-muted">
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-app-primary" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
