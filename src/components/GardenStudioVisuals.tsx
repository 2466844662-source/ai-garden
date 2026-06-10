'use client';

import { useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { seasons } from '@/lib/seasons';
import { useLang, useT } from '@/lib/i18n';
import type { ClimateData, DesignConcept, IdentifiedPlant, PlantPlacement, PlantRecommendation, PreferenceAnswers, PreviewVersion, Season, SeasonalPreviewVersion } from '@/types';

type DraftPreferenceAnswers = Partial<PreferenceAnswers> & {
  colors?: string[];
  plantMood?: string[];
  avoid?: string[];
};

const paletteColor: Record<string, string> = {
  green: '#047857',
  purple: '#8b5cf6',
  white: '#f8fafc',
  pink: '#ec4899',
  yellow: '#f59e0b',
  blue: '#0ea5e9',
};

const zhPreferenceLabels: Record<string, string> = {
  'Relaxing outdoor retreat': '放松的户外休憩空间',
  'Family gathering spot': '家庭聚会空间',
  'Low-water curb appeal': '节水型门前景观',
  'Pollinator-friendly garden': '吸引蜂蝶的友好花园',
  'Natural cottage garden': '自然乡村花园',
  'Modern minimal garden': '现代极简花园',
  'Mediterranean courtyard': '地中海庭院',
  'Wild native meadow': '野趣本土草甸',
  replace: '重新设计',
  'keep-mature': '保留成熟植物',
  'keep-marked': '保留指定区域',
  'soft texture': '柔和质感',
  'seasonal flowers': '季节花朵',
  'fragrant herbs': '芳香草本',
  'architectural shapes': '建筑感形态',
  'native habitat': '本土生态感',
  'thorny plants': '带刺植物',
  'high-maintenance plants': '高维护植物',
  'strong fragrance': '浓烈香味',
  'messy fruit': '容易掉果',
  'bright orange flowers': '鲜橙色花朵',
};

function getLocalizedValue(value: string, t: ReturnType<typeof useT>, lang: string) {
  const labels: Record<string, string> = {
    low: t.values.low,
    medium: t.values.medium,
    high: t.values.high,
    'not-sure': t.values.notSure,
    green: t.values.green,
    purple: t.values.purple,
    white: t.values.white,
    pink: t.values.pink,
    yellow: t.values.yellow,
    blue: t.values.blue,
  };
  if (lang === 'zh' && zhPreferenceLabels[value]) return zhPreferenceLabels[value];
  return labels[value] || value;
}

function getLocalizedBudget(value: PreferenceAnswers['budget'], t: ReturnType<typeof useT>, lang: string) {
  if (lang === 'zh') {
    const labels: Record<PreferenceAnswers['budget'], string> = {
      low: '低预算',
      medium: '中等预算',
      high: '高预算',
      'not-sure': '预算不确定',
    };
    return labels[value];
  }
  return `${getLocalizedValue(value, t, lang)} budget`;
}

export function GardenBeforeAfter({
  before,
  after,
  beforeLabel = 'Current garden',
  afterLabel = 'AI concept',
  compact = false,
}: {
  before?: string | null;
  after?: string | null;
  beforeLabel?: string;
  afterLabel?: string;
  compact?: boolean;
}) {
  const [position, setPosition] = useState(54);
  const compareRef = useRef<HTMLDivElement>(null);
  const fallbackBefore = 'linear-gradient(135deg, #7c8b63 0%, #d6c7a6 48%, #475569 100%)';
  const fallbackAfter = 'linear-gradient(135deg, #123026 0%, #047857 44%, #f6c453 100%)';
  const setPositionFromClientX = (clientX: number) => {
    const bounds = compareRef.current?.getBoundingClientRect();
    if (!bounds) return;
    const nextPosition = ((clientX - bounds.left) / bounds.width) * 100;
    setPosition(Math.min(82, Math.max(18, Math.round(nextPosition))));
  };

  return (
    <div
      ref={compareRef}
      className={`studio-compare cursor-ew-resize touch-pan-y select-none ${compact ? 'aspect-[4/3]' : 'aspect-[5/4] sm:aspect-[4/3]'}`}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        setPositionFromClientX(event.clientX);
      }}
      onPointerMove={(event) => {
        if (event.buttons !== 1) return;
        setPositionFromClientX(event.clientX);
      }}
    >
      <div className="absolute inset-0">
        {before ? (
          <Image src={before} alt={beforeLabel} width={900} height={675} unoptimized className="h-full w-full object-cover" />
        ) : (
          <div className="h-full w-full" style={{ background: fallbackBefore }} />
        )}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_28%_18%,rgb(255_255_255_/_0.35),transparent_18rem)]" />
      </div>
      <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 0 0 ${position}%)` }}>
        {after ? (
          <Image src={after} alt={afterLabel} width={900} height={675} unoptimized className="h-full w-full object-cover" />
        ) : (
          <div className="h-full w-full" style={{ background: fallbackAfter }} />
        )}
      </div>
      <div className="pointer-events-none absolute inset-y-0 z-10" style={{ left: `${position}%` }}>
        <div className="h-full w-px bg-white/90 shadow-[0_0_20px_rgb(255_255_255_/_0.9)]" />
        <div className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-soil-950/70 text-white shadow-studio backdrop-blur-md">
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M8 7 3 12l5 5M16 7l5 5-5 5" />
          </svg>
        </div>
      </div>
      <input
        aria-label="Compare before and after garden design"
        type="range"
        min="18"
        max="82"
        value={position}
        onChange={(event) => setPosition(Number(event.target.value))}
        className="absolute inset-0 z-20 h-full w-full cursor-ew-resize opacity-0"
      />
      <div className="pointer-events-none absolute left-4 top-4 z-30 rounded-full border border-white/[0.35] bg-soil-950/[0.55] px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
        {beforeLabel}
      </div>
      <div className="pointer-events-none absolute right-4 top-4 z-30 rounded-full border border-white/[0.35] bg-sun-300/90 px-3 py-1 text-xs font-bold text-soil-950 backdrop-blur-md">
        {afterLabel}
      </div>
    </div>
  );
}

export function GardenDesignOverlay() {
  const t = useT();
  return (
    <div className="pointer-events-none absolute inset-0">
      <div className="absolute left-[13%] top-[18%] h-20 w-28 rounded-[2rem] border border-white/60 bg-white/10 backdrop-blur-[1px]" />
      <div className="absolute right-[16%] top-[33%] h-24 w-24 rounded-full border border-sun-200/80 bg-sun-200/10" />
      <div className="absolute bottom-[20%] left-[18%] h-28 w-56 -rotate-6 rounded-full border border-white/70 bg-white/10" />
      <div className="absolute left-[18%] top-[20%] rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-garden-900 shadow-studio-sm">
        {t.studio.sunlight}
      </div>
      <div className="absolute right-[12%] top-[46%] rounded-full bg-soil-950/70 px-2.5 py-1 text-[11px] font-bold text-white shadow-studio-sm">
        {t.studio.waterWiseLayer}
      </div>
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 640 480" fill="none" aria-hidden="true">
        <path d="M92 358C185 280 282 395 402 318C493 260 555 294 612 232" stroke="white" strokeWidth="18" strokeLinecap="round" opacity=".72" />
        <path d="M96 358C190 281 284 390 400 318C492 262 552 293 611 233" stroke="#f6c453" strokeWidth="3" strokeDasharray="10 12" strokeLinecap="round" opacity=".9" />
      </svg>
    </div>
  );
}

export function AILensOverlay({
  image,
  label = 'AI lens',
}: {
  image?: string | null;
  label?: string;
}) {
  const t = useT();
  return (
    <div className="studio-frame">
      {image ? (
        <Image src={image} alt="Garden analysis canvas" width={900} height={675} unoptimized className="h-full w-full object-cover" />
      ) : (
        <div className="h-full w-full bg-gradient-to-br from-[#f5f5f7] via-white to-[#e8f2ec]" />
      )}
      <div className="absolute left-4 top-4 rounded-full border border-white/20 bg-black/[0.35] px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
        {label}
      </div>
      <div className="absolute bottom-4 left-4 right-4 grid gap-2 sm:grid-cols-3">
        {[t.recognition.plantingBed, t.values.partial, t.recognition.openPath].map((item) => (
          <span key={item} className="rounded-full border border-white/20 bg-black/[0.35] px-3 py-2 text-xs font-semibold text-white backdrop-blur-md">
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

export function GenerativeProgressStory({ title }: { title?: string }) {
  const t = useT();
  const steps = [t.studio.readingSunlight, t.studio.matchingClimate, t.studio.composingPlantingLayers, t.studio.renderingConcept];
  return (
    <div className="editorial-card overflow-hidden p-6">
      <div className="flex items-center gap-4">
        <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-app-primary/[0.15] text-app-primary">
          <span className="h-2.5 w-2.5 rounded-full bg-app-primary animate-pulse-soft" />
        </div>
        <div>
          <p className="text-sm font-semibold text-app-primary">{t.studio.aiStudio}</p>
          <h2 className="text-xl font-semibold text-app-text">{title || t.studio.buildingConcept}</h2>
        </div>
      </div>
      <div className="mt-6 grid gap-3">
        {steps.map((step, index) => (
          <div key={step} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.08] p-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-app-primary/[0.15] text-xs font-semibold text-app-primary">{index + 1}</span>
            <span className="flex-1 text-sm font-medium text-app-text">{step}</span>
            <span className="h-2 w-16 overflow-hidden rounded-full bg-app-border/[0.15]">
              <span className="block h-full w-2/3 rounded-full bg-app-primary animate-shimmer" />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BriefChips({
  preferences,
  climateData,
}: {
  preferences?: DraftPreferenceAnswers | null;
  climateData?: ClimateData | null;
}) {
  const t = useT();
  const [lang] = useLang();
  const valueLabel = (value: string) => getLocalizedValue(value, t, lang);
  const chips = [
    preferences?.purpose ? valueLabel(preferences.purpose) : null,
    preferences?.style ? valueLabel(preferences.style) : null,
    preferences?.maintenance ? `${valueLabel(preferences.maintenance)} ${t.values.care}` : null,
    climateData?.zoneLabel,
    ...(preferences?.colors || []).slice(0, 3).map((color) => valueLabel(color)),
  ].filter(Boolean) as string[];

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {chips.map((chip) => (
        <span key={chip} className="rounded-full border border-white/[0.15] bg-white/[0.08] px-3 py-1.5 text-xs font-semibold text-app-muted">
          {chip}
        </span>
      ))}
    </div>
  );
}

export function PlantPalette({ colors }: { colors?: string[] }) {
  const t = useT();
  const colorLabel = (color: string) => {
    const labels: Record<string, string> = {
      green: t.values.green,
      purple: t.values.purple,
      white: t.values.white,
      pink: t.values.pink,
      yellow: t.values.yellow,
      blue: t.values.blue,
    };
    return labels[color] || color;
  };
  const visible = (colors && colors.length ? colors : ['green', 'purple', 'white']).slice(0, 5);
  return (
    <div className="flex items-center gap-2">
      {visible.map((color) => (
        <span key={color} className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/10 px-2.5 py-1 text-xs font-semibold text-app-text backdrop-blur-xl">
          <span className="h-3 w-3 rounded-full border border-soil-950/10" style={{ backgroundColor: paletteColor[color] || color }} />
          {colorLabel(color)}
        </span>
      ))}
    </div>
  );
}

export function LayeredGardenMap({
  recommendations,
  concept,
  placements,
  backgroundImage,
}: {
  recommendations: PlantRecommendation[];
  concept?: DesignConcept | null;
  placements?: PlantPlacement[];
  backgroundImage?: string | null;
}) {
  const t = useT();
  const [lang] = useLang();
  const selected = recommendations
    .filter((rec) => !concept || concept.plantIds.includes(rec.plant.id))
    .slice(0, 6);
  const plantById = new Map(recommendations.map((rec) => [rec.plant.id, rec.plant]));
  const aiPlacements = placements?.filter((placement) => plantById.has(placement.plantId)).slice(0, 8) || [];
  const fallbackPlacements: PlantPlacement[] = selected.map((rec, index) => {
    const slots = [
      { x: 25, y: 64, labelX: 20, labelY: 56 },
      { x: 42, y: 56, labelX: 40, labelY: 47 },
      { x: 58, y: 48, labelX: 60, labelY: 40 },
      { x: 72, y: 57, labelX: 74, labelY: 48 },
      { x: 34, y: 73, labelX: 31, labelY: 82 },
      { x: 66, y: 72, labelX: 69, labelY: 82 },
    ];
    const slot = slots[index % slots.length];
    return {
      code: String.fromCharCode(65 + index),
      plantId: rec.plant.id,
      label: rec.plant.chineseName || rec.plant.commonName,
      layer: rec.plant.layoutRole || 'mid',
      quantity: rec.plant.type === 'flower' || rec.plant.type === 'grass' ? 5 : 1,
      spacingCm: rec.plant.spacingCm || [35, 45],
      reason: rec.reason,
      ...slot,
    };
  });
  const visiblePlacements = aiPlacements.length ? aiPlacements : fallbackPlacements;
  const layerLabel = (layer: PlantPlacement['layer']) => {
    const labels: Record<PlantPlacement['layer'], string> = {
      background: lang === 'zh' ? '后排骨架' : 'Back structure',
      focal: lang === 'zh' ? '视觉焦点' : 'Focal point',
      main: lang === 'zh' ? '主花层' : 'Main planting',
      mid: lang === 'zh' ? '中层植物' : 'Mid layer',
      edge: lang === 'zh' ? '边缘植物' : 'Edge planting',
      groundcover: lang === 'zh' ? '地被层' : 'Groundcover',
    };
    return labels[layer] || layer;
  };
  const markerStyle = (layer: PlantPlacement['layer']) => {
    const styles: Record<PlantPlacement['layer'], { color: string; size: number }> = {
      background: { color: '#2f6f46', size: 68 },
      focal: { color: '#c8a24a', size: 72 },
      main: { color: '#8f5bd8', size: 58 },
      mid: { color: '#22c55e', size: 54 },
      edge: { color: '#6ee7b7', size: 46 },
      groundcover: { color: '#a7f3d0', size: 42 },
    };
    return styles[layer] || styles.mid;
  };

  return (
    <div className="editorial-card overflow-hidden p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-app-primary">{lang === 'zh' ? '基于原图标注' : 'Annotated on your photo'}</p>
          <h3 className="mt-1 text-lg font-semibold text-app-text">{lang === 'zh' ? '植物布局图' : 'Planting layout'}</h3>
        </div>
        <span className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs font-semibold text-app-muted">{visiblePlacements.length} {t.studio.plants}</span>
      </div>
      <div className="relative mt-5 aspect-[4/3] overflow-hidden rounded-2xl border border-white/10 bg-[linear-gradient(135deg,rgb(16_28_24),rgb(39_56_43))] sm:aspect-[16/10]">
        {backgroundImage ? (
          <Image src={backgroundImage} alt="Annotated garden planting positions" fill unoptimized className="object-cover" />
        ) : (
          <div className="absolute inset-0">
            <div className="absolute inset-x-0 top-0 h-[16%] bg-white/10 text-center text-xs font-bold leading-[3rem] text-app-muted">{lang === 'zh' ? '房屋 / 围栏' : 'House / fence'}</div>
            <div className="absolute bottom-[6%] left-[10%] right-[10%] h-[24%] rounded-t-[100%] bg-white/[0.16] text-center text-sm font-bold leading-[4.5rem] text-app-muted">{lang === 'zh' ? '路径 / 入口' : 'Path / entry'}</div>
            <div className="absolute bottom-[22%] left-[7%] right-[7%] top-[18%] rounded-b-[45%] rounded-t-[16%] bg-[radial-gradient(circle_at_28%_40%,#bbf7d0,transparent_8rem),radial-gradient(circle_at_68%_46%,#f9a8d4,transparent_7rem),linear-gradient(135deg,#355f35,#84a85f)] opacity-90" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/10 to-black/25" />
        {visiblePlacements.map((placement) => {
          const plant = plantById.get(placement.plantId);
          const style = markerStyle(placement.layer);
          return (
            <div key={`${placement.code}-${placement.plantId}`} className="absolute" style={{ left: `${placement.x}%`, top: `${placement.y}%` }}>
              <span
                className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/60 opacity-70 shadow-[0_0_30px_rgb(255_255_255_/_0.22)]"
                style={{ width: style.size, height: style.size, backgroundColor: style.color }}
              />
              {Array.from({ length: Math.min(placement.quantity, 6) }).map((_, index) => (
                <span
                  key={index}
                  className="absolute h-3 w-3 rounded-full border border-white/60"
                  style={{
                    left: `${Math.cos(index * 1.2) * 16}px`,
                    top: `${Math.sin(index * 1.2) * 13}px`,
                    backgroundColor: style.color,
                  }}
                />
              ))}
              <span className="absolute flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-soil-950/80 text-sm font-black text-white shadow-studio-sm backdrop-blur-md">
                {placement.code}
              </span>
              <span className="absolute left-5 top-4 hidden max-w-[9rem] rounded-full border border-white/[0.18] bg-soil-950/[0.76] px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md sm:block">
                {plant?.chineseName || plant?.commonName || placement.label} x{placement.quantity}
              </span>
            </div>
          );
        })}
      </div>
      {visiblePlacements.length > 0 && (
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {visiblePlacements.slice(0, 8).map((placement) => {
            const plant = plantById.get(placement.plantId);
            return (
              <div key={`${placement.code}-note`} className="rounded-2xl border border-white/10 bg-white/[0.06] p-3">
                <div className="mb-2 flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-app-primary text-xs font-black text-app-primary-contrast">{placement.code}</span>
                  <p className="min-w-0 flex-1 truncate text-xs font-bold text-app-text">{plant?.chineseName || plant?.commonName || placement.label}</p>
                </div>
                <p className="text-[11px] font-semibold text-app-primary">{layerLabel(placement.layer)} / x{placement.quantity} / {placement.spacingCm[0]}-{placement.spacingCm[1]}cm</p>
                <p className="mt-1 text-xs leading-5 text-app-muted">{placement.reason}</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function VersionTimeline({
  versions,
  onSelect,
}: {
  versions: PreviewVersion[];
  onSelect: (imageUrl: string) => void;
}) {
  const t = useT();
  const visible = versions.slice(0, 6);
  if (visible.length <= 1) return null;

  return (
    <div className="editorial-card p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-bold text-app-text">{t.preview.versionTimeline}</p>
        <p className="text-xs font-semibold text-app-muted">{versions.length} {t.preview.renders}</p>
      </div>
      <div className="flex gap-3 overflow-x-auto pb-1">
        {visible.map((version, index) => (
          <button
            key={version.id}
            onClick={() => onSelect(version.imageUrl)}
            className="group w-28 shrink-0 text-left"
          >
            <span className="relative block overflow-hidden rounded-2xl border border-white/[0.15] bg-white/[0.08] transition-colors duration-200 group-hover:border-app-primary">
              <Image src={version.imageUrl} alt={`Garden preview version ${visible.length - index}`} width={180} height={135} unoptimized className="aspect-[4/3] w-full object-cover" />
            </span>
            <span className="mt-2 block truncate text-xs font-bold text-app-text">v{versions.length - index}</span>
            <span className="block truncate text-[11px] font-semibold text-app-muted">{version.feedback?.rating || t.preview.firstRender}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function SeasonTimeline({
  versions,
  selectedSeason,
  onSeasonChange,
  onGenerate,
  isGenerating = false,
}: {
  versions: SeasonalPreviewVersion[];
  selectedSeason: Season;
  onSeasonChange: (season: Season) => void;
  onGenerate: () => void;
  isGenerating?: boolean;
}) {
  const t = useT();
  const selectedIndex = Math.max(0, seasons.indexOf(selectedSeason));
  const current = versions.find((version) => version.season === selectedSeason);
  const selectedSeasonText = t.preview.seasons[selectedSeason];

  return (
    <section className="editorial-card overflow-hidden p-4 sm:p-5">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-app-primary">{t.preview.seasonalPreview}</p>
          <h3 className="mt-1 text-lg font-semibold text-app-text">{t.preview.fourSeasonTimeline}</h3>
          <p className="mt-1 text-sm leading-6 text-app-muted">{selectedSeasonText.cue}</p>
        </div>
        <button
          type="button"
          onClick={onGenerate}
          disabled={isGenerating}
          className="btn-secondary justify-center sm:min-w-40"
        >
          {isGenerating ? t.preview.seasonGenerating : versions.length === seasons.length ? t.preview.regenerateSeasons : t.preview.generateSeasons}
        </button>
      </div>

      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/10 bg-[linear-gradient(135deg,rgb(9_18_30),rgb(23_48_49),rgb(8_14_24))]">
        {current ? (
          <Image
            src={current.imageUrl}
            alt={`${t.preview.seasons[current.season].label} garden preview`}
            width={900}
            height={675}
            unoptimized
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center p-8 text-center">
            <div>
              <p className="text-sm font-bold uppercase text-app-primary">{selectedSeasonText.label}</p>
              <p className="mt-2 text-lg font-bold text-app-text">{t.preview.seasonNotGenerated}</p>
              <p className="mt-2 text-sm leading-6 text-app-muted">{t.preview.seasonNotGeneratedDesc}</p>
            </div>
          </div>
        )}
        <div className="pointer-events-none absolute left-4 top-4 rounded-full border border-white/20 bg-black/[0.35] px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
          {selectedSeasonText.label}
        </div>
      </div>

      <div className="mt-5">
        <input
          aria-label={t.preview.selectSeason}
          type="range"
          min="0"
          max={seasons.length - 1}
          step="1"
          value={selectedIndex}
          onChange={(event) => onSeasonChange(seasons[Number(event.target.value)])}
          className="h-2 w-full cursor-pointer accent-garden-700"
        />
        <div className="mt-3 grid grid-cols-4 gap-2">
          {seasons.map((season) => {
            const hasVersion = versions.some((version) => version.season === season);
            const active = season === selectedSeason;
            return (
              <button
                key={season}
                type="button"
                onClick={() => onSeasonChange(season)}
                className={`rounded-2xl border px-2 py-3 text-center text-xs font-bold transition-colors ${
                  active
                    ? 'border-app-primary bg-app-primary text-white'
                    : 'border-white/[0.15] bg-white/[0.08] text-app-muted hover:bg-white/10'
                }`}
              >
                <span className="block">{t.preview.seasons[season].label}</span>
                <span className={`mt-1 block text-[10px] font-semibold ${active ? 'text-white/75' : hasVersion ? 'text-app-primary' : 'text-app-muted/70'}`}>
                  {hasVersion ? t.preview.ready : t.preview.pending}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function PlantMatchMeter({ score }: { score?: number }) {
  const pct = Math.round((score || 0) * 100);
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/10 px-2.5 py-1 text-xs font-semibold text-app-text">
      <span className="h-1.5 w-10 overflow-hidden rounded-full bg-soil-950/10">
        <span className="block h-full rounded-full bg-app-primary" style={{ width: `${Math.max(10, pct)}%` }} />
      </span>
      {pct}%
    </span>
  );
}

export function useAnswerPreview(answers?: DraftPreferenceAnswers | null) {
  const t = useT();
  const [lang] = useLang();
  return useMemo(() => {
    if (!answers) return [];
    return [
      answers.purpose ? getLocalizedValue(answers.purpose, t, lang) : '',
      answers.style ? getLocalizedValue(answers.style, t, lang) : '',
      answers.budget ? getLocalizedBudget(answers.budget, t, lang) : '',
      answers.preserveExisting ? getLocalizedValue(answers.preserveExisting, t, lang) : '',
      ...(answers.plantMood || []).slice(0, 2).map((mood) => getLocalizedValue(mood, t, lang)),
    ].filter(Boolean);
  }, [answers, lang, t]);
}
