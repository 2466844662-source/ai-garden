'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { parsePlantingMask, type PlantingMaskAnalysis } from '@/lib/placement-engine';
import { perspectiveMatrix, rectifyMask, rectifyPoint } from '@/lib/perspective';
import { seasons } from '@/lib/seasons';
import { useLang, useT } from '@/lib/i18n';
import { getPlantDisplayCopy, getPlantRecommendationReason } from '@/lib/plant-display';
import type { ClimateData, DesignConcept, IdentifiedPlant, PerspectiveCalibration, PlantPlacement, PlantRecommendation, PreferenceAnswers, PreviewVersion, SceneAnalysis, Season, SeasonalPreviewVersion } from '@/types';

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

const placementColor: Record<string, string> = {
  background: '#2f6f46',
  focal: '#f4c542',
  main: '#f5d56d',
  mid: '#f4c7d7',
  edge: '#6fae4f',
  groundcover: '#f8fafc',
};

const placementTextColor: Record<string, string> = {
  background: '#ffffff',
  focal: '#1f2933',
  main: '#1f2933',
  mid: '#1f2933',
  edge: '#ffffff',
  groundcover: '#1f2933',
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

function placementTone(layer: PlantPlacement['layer']) {
  return placementColor[layer] || '#22c55e';
}

function placementTextTone(layer: PlantPlacement['layer']) {
  return placementTextColor[layer] || '#ffffff';
}

function layerLabel(layer: PlantPlacement['layer'], lang: string) {
  const labels: Record<PlantPlacement['layer'], string> = {
    background: lang === 'zh' ? '后排骨架' : 'Back structure',
    focal: lang === 'zh' ? '视觉焦点' : 'Focal point',
    main: lang === 'zh' ? '主花层' : 'Main planting',
    mid: lang === 'zh' ? '中层植物' : 'Mid layer',
    edge: lang === 'zh' ? '边缘植物' : 'Edge planting',
    groundcover: lang === 'zh' ? '地被层' : 'Groundcover',
  };
  return labels[layer] || layer;
}

function rowLabel(row: PlantPlacement['row'], lang: string) {
  if (row === 'back') return lang === 'zh' ? '后排' : 'Back row';
  if (row === 'front') return lang === 'zh' ? '前缘' : 'Front edge';
  return lang === 'zh' ? '中层' : 'Middle row';
}

function patternLabel(pattern: PlantPlacement['plantingPattern'], lang: string) {
  const labels: Record<NonNullable<PlantPlacement['plantingPattern']>, string> = {
    single: lang === 'zh' ? '单株' : 'Single',
    group: lang === 'zh' ? '组团' : 'Group',
    drift: lang === 'zh' ? '片植' : 'Drift',
    'edge-line': lang === 'zh' ? '边线' : 'Edge line',
  };
  return labels[pattern || 'group'];
}

function planLegendItems(lang: string) {
  return [
    { color: '#d8d2c8', label: lang === 'zh' ? '房屋' : 'House' },
    { color: '#c8b69e', label: lang === 'zh' ? '走道' : 'Walk' },
    { color: '#b8d89a', label: lang === 'zh' ? '草坪' : 'Lawn' },
    { color: '#8a6a4b', label: lang === 'zh' ? '种植区' : 'Bed' },
    { color: '#4f7541', label: lang === 'zh' ? '保留植物' : 'Existing' },
  ];
}

function plantingPlanPosition(placement: PlantPlacement, index: number, total: number, mask?: PlantingMaskAnalysis | null) {
  const bounds = mask?.bounds || { minX: 10, maxX: 90, minY: 18, maxY: 86 };
  const width = Math.max(20, bounds.maxX - bounds.minX);
  const row = placement.row || (placement.layer === 'background' ? 'back' : placement.layer === 'edge' || placement.layer === 'groundcover' ? 'front' : 'middle');
  const yRatio = row === 'back' ? 0.2 : row === 'front' ? 0.78 : 0.5;
  const rowPeers = Math.max(1, total);
  const xRatio = rowPeers <= 1 ? 0.5 : (index + 1) / (rowPeers + 1);
  return {
    x: Math.min(90, Math.max(10, bounds.minX + width * xRatio)),
    y: row === 'middle'
      ? Math.min(82, Math.max(24, placement.y))
      : Math.min(88, Math.max(12, bounds.minY + (bounds.maxY - bounds.minY) * yRatio)),
  };
}

function maskSilhouettePath(mask: PlantingMaskAnalysis | null, fallbackPath: string) {
  if (!mask || mask.samples.length < 8) return fallbackPath;
  const { minX, maxX } = mask.bounds;
  const width = Math.max(1, maxX - minX);
  const binCount = 34;
  const bins = Array.from({ length: binCount }, (_, index) => {
    const start = minX + (width * index) / binCount;
    const end = minX + (width * (index + 1)) / binCount;
    const samples = mask.samples.filter((sample) => sample.x >= start && sample.x <= end);
    if (samples.length === 0) return null;
    const x = samples.reduce((sum, sample) => sum + sample.x, 0) / samples.length;
    const minY = Math.min(...samples.map((sample) => sample.y));
    const maxY = Math.max(...samples.map((sample) => sample.y));
    return { x, minY, maxY };
  }).filter((bin): bin is { x: number; minY: number; maxY: number } => Boolean(bin));

  if (bins.length < 4) return fallbackPath;

  const top = bins.map((bin) => ({ x: bin.x, y: bin.minY }));
  const bottom = [...bins].reverse().map((bin) => ({ x: bin.x, y: bin.maxY }));
  const points = [...top, ...bottom];
  return `M ${points[0].x} ${points[0].y} ${points.slice(1).map((point) => `L ${point.x} ${point.y}`).join(' ')} Z`;
}

function maskRowLabelX(outline: { minX: number; maxX: number }) {
  return clampNumber(outline.minX + 2.2, 4, 72);
}

function clusterDots(placement: PlantPlacement) {
  const quantity = Math.min(placement.quantity || 1, 5);
  const pattern = placement.plantingPattern || 'group';
  if (pattern === 'edge-line') {
    return Array.from({ length: quantity }).map((_, index) => ({
      x: quantity === 1 ? 0 : -12 + (24 * index) / (quantity - 1),
      y: index % 2 === 0 ? -1.2 : 1.2,
    }));
  }
  if (pattern === 'drift') {
    return Array.from({ length: quantity }).map((_, index) => ({
      x: Math.cos(index * 1.38) * (5.5 + index * 0.9),
      y: Math.sin(index * 1.38) * (3.8 + index * 0.8),
    }));
  }
  if (pattern === 'single') return [{ x: 0, y: 0 }];
  return Array.from({ length: quantity }).map((_, index) => ({
    x: Math.cos(index * 1.26) * 7.5,
    y: Math.sin(index * 1.26) * 5.8,
  }));
}

function rowGuideY(outline: { minY: number; maxY: number }, outlineHeight: number, row: 'back' | 'middle' | 'front') {
  if (row === 'back') return outline.minY + outlineHeight * 0.24;
  if (row === 'front') return outline.minY + outlineHeight * 0.76;
  return outline.minY + outlineHeight * 0.5;
}

function groupMarkerSize(placement: PlantPlacement) {
  const base = placement.layer === 'background' ? 7.8 : placement.layer === 'edge' || placement.layer === 'groundcover' ? 6.4 : 6.9;
  const quantityBonus = Math.min(2.2, Math.max(0, (placement.quantity - 1) * 0.45));
  return base + quantityBonus;
}

function clampNumber(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function placementRegionMetrics(placement: PlantPlacement) {
  const matureSpread = placement.matureSpreadCm;
  const spreadAverage = matureSpread ? (matureSpread[0] + matureSpread[1]) / 2 : 55;
  const spreadScale = clampNumber(spreadAverage / 80, 0.72, 1.45);
  const quantityScale = Math.sqrt(Math.max(1, placement.quantity || 1));
  const layer = placement.layer;

  if (placement.plantingPattern === 'edge-line' || layer === 'edge') {
    return { rx: clampNumber(8.5 + quantityScale * 2.7, 10, 20), ry: clampNumber(3.8 * spreadScale, 3.2, 6.2), kind: 'band' as const };
  }
  if (layer === 'groundcover') {
    return { rx: clampNumber(10 + quantityScale * 3.2, 12, 23), ry: clampNumber(3.4 * spreadScale, 3, 5.6), kind: 'groundcover' as const };
  }
  if (layer === 'background') {
    return { rx: clampNumber(8.5 * spreadScale + quantityScale * 1.4, 10, 17), ry: clampNumber(7.4 * spreadScale, 7, 13), kind: 'mass' as const };
  }
  if (layer === 'focal') {
    return { rx: clampNumber(7.8 * spreadScale + quantityScale, 8.5, 14), ry: clampNumber(7.8 * spreadScale + quantityScale, 8.5, 14), kind: 'focal' as const };
  }
  return { rx: clampNumber(7.2 * spreadScale + quantityScale * 1.5, 8.5, 15.5), ry: clampNumber(5.8 * spreadScale + quantityScale * 0.8, 6.2, 11), kind: 'mass' as const };
}

function organicRegionPath(cx: number, cy: number, rx: number, ry: number) {
  return `M ${cx - rx * 0.96} ${cy - ry * 0.08}
    C ${cx - rx * 0.92} ${cy - ry * 0.82}, ${cx - rx * 0.34} ${cy - ry * 1.06}, ${cx + rx * 0.1} ${cy - ry * 0.92}
    C ${cx + rx * 0.82} ${cy - ry * 1.08}, ${cx + rx * 1.06} ${cy - ry * 0.34}, ${cx + rx * 0.9} ${cy + ry * 0.16}
    C ${cx + rx * 0.82} ${cy + ry * 0.86}, ${cx + rx * 0.14} ${cy + ry * 1.06}, ${cx - rx * 0.24} ${cy + ry * 0.9}
    C ${cx - rx * 0.86} ${cy + ry * 0.86}, ${cx - rx * 1.08} ${cy + ry * 0.34}, ${cx - rx * 0.96} ${cy - ry * 0.08} Z`;
}

function regionOpacity(placement: PlantPlacement) {
  if (placement.layer === 'groundcover') return 0.76;
  if (placement.layer === 'edge') return 0.84;
  return 0.91;
}

function renderPlanRegion({
  placement,
  pos,
  color,
  textColor,
}: {
  placement: PlantPlacement;
  pos: { x: number; y: number };
  color: string;
  textColor: string;
}) {
  const metrics = placementRegionMetrics(placement);
  const rx = metrics.rx;
  const ry = metrics.ry;
  const labelY = metrics.kind === 'groundcover' || metrics.kind === 'band' ? 1.65 : 2.25;
  const quantityY = ry + 4.3;

  return (
    <g key={`${placement.code}-${placement.plantId}-region`} transform={`translate(${pos.x} ${pos.y})`}>
      {metrics.kind === 'band' || metrics.kind === 'groundcover' ? (
        <rect x={-rx} y={-ry} width={rx * 2} height={ry * 2} rx={ry} fill={color} opacity={regionOpacity(placement)} stroke="white" strokeWidth=".7" />
      ) : (
        <path d={organicRegionPath(0, 0, rx, ry)} fill={color} opacity={regionOpacity(placement)} stroke="white" strokeWidth=".7" />
      )}
      {clusterDots(placement).map((dot, index) => (
        <circle
          key={index}
          cx={clampNumber(dot.x * 0.9, -rx + 1.8, rx - 1.8)}
          cy={clampNumber(dot.y * 0.85, -ry + 1.8, ry - 1.8)}
          r={metrics.kind === 'groundcover' ? '.78' : '1.05'}
          fill="rgba(255,255,255,.72)"
          stroke="rgba(23,36,28,.18)"
          strokeWidth=".22"
        />
      ))}
      <circle cx="0" cy="0" r={metrics.kind === 'groundcover' || metrics.kind === 'band' ? 4 : 4.6} fill="rgba(255,255,255,.9)" stroke="rgba(23,36,28,.18)" strokeWidth=".28" />
      <text x="0" y={labelY} textAnchor="middle" className="text-[6px] font-black" fill="#173b24">
        {placement.code}
      </text>
      <rect x="-5.8" y={quantityY - 3.2} width="11.6" height="4.3" rx="1.6" fill="rgba(255,255,255,.9)" stroke="rgba(23,36,28,.18)" strokeWidth=".22" />
      <text x="0" y={quantityY - 0.1} textAnchor="middle" className="fill-[#173b24] text-[2.45px] font-black">x{placement.quantity}</text>
    </g>
  );
}

function escapeXml(value: string) {
  return value.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&apos;',
    };
    return entities[char];
  });
}

export function PlantingPlanMap({
  recommendations,
  placements,
  maskImage,
  backgroundImage,
  title,
  subtitle,
  mode = 'layout',
  compact = false,
  perspectiveCalibration,
}: {
  recommendations: PlantRecommendation[];
  placements?: PlantPlacement[];
  maskImage?: string | null;
  backgroundImage?: string | null;
  title?: string;
  subtitle?: string;
  mode?: 'before' | 'layout';
  compact?: boolean;
  perspectiveCalibration?: PerspectiveCalibration | null;
}) {
  const [lang] = useLang();
  const [mask, setMask] = useState<PlantingMaskAnalysis | null>(null);
  const plantById = useMemo(() => new Map(recommendations.map((rec) => [rec.plant.id, rec.plant])), [recommendations]);
  const visiblePlacements = useMemo(
    () => (placements || []).filter((placement) => plantById.has(placement.plantId)).slice(0, 8),
    [placements, plantById]
  );
  const rectificationMatrix = useMemo(() => perspectiveMatrix(perspectiveCalibration), [perspectiveCalibration]);
  const planMask = useMemo(() => rectifyMask(mask, rectificationMatrix), [mask, rectificationMatrix]);

  useEffect(() => {
    let cancelled = false;
    if (!maskImage?.startsWith('data:image')) {
      setMask(null);
      return;
    }
    parsePlantingMask(maskImage)
      .then((analysis) => {
        if (!cancelled) setMask(analysis);
      })
      .catch(() => {
        if (!cancelled) setMask(null);
      });
    return () => {
      cancelled = true;
    };
  }, [maskImage]);

  if (!maskImage || visiblePlacements.length === 0) {
    return (
      <section className="editorial-card p-5">
        <p className="text-sm font-semibold text-app-primary">{title || (lang === 'zh' ? '平面种植图' : 'Planting plan map')}</p>
        <h3 className="mt-1 text-lg font-semibold text-app-text">{lang === 'zh' ? '先选择可种植区域' : 'Choose a plantable area first'}</h3>
        <p className="mt-2 text-sm leading-6 text-app-muted">
          {lang === 'zh'
            ? '平面点位图只会在已圈选的种植区内生成，避免照片透视导致看不清具体种在哪里。'
            : 'The plan map is generated only after a planting area is selected, so positions are not hidden by photo perspective.'}
        </p>
      </section>
    );
  }

  const rowCounts = visiblePlacements.reduce<Record<string, number>>((counts, placement) => {
    const row = placement.row || 'middle';
    counts[row] = (counts[row] || 0) + 1;
    return counts;
  }, {});
  const rowSeen: Record<string, number> = {};
  const outline = planMask?.bounds || { minX: 8, maxX: 92, minY: 16, maxY: 88 };
  const outlineWidth = Math.max(30, outline.maxX - outline.minX);
  const outlineHeight = Math.max(34, outline.maxY - outline.minY);
  const showBeforePhoto = mode === 'before';
  const usePhotoBase = Boolean(backgroundImage) && showBeforePhoto;
  const fallbackBedPath = `M ${outline.minX + outlineWidth * 0.06} ${outline.minY + outlineHeight * 0.08}
    C ${outline.minX + outlineWidth * 0.3} ${outline.minY + outlineHeight * 0.01}, ${outline.minX + outlineWidth * 0.72} ${outline.minY + outlineHeight * 0.02}, ${outline.maxX - outlineWidth * 0.07} ${outline.minY + outlineHeight * 0.11}
    C ${outline.maxX + 1.5} ${outline.minY + outlineHeight * 0.38}, ${outline.maxX - 1.5} ${outline.minY + outlineHeight * 0.72}, ${outline.maxX - outlineWidth * 0.14} ${outline.maxY - outlineHeight * 0.07}
    C ${outline.minX + outlineWidth * 0.66} ${outline.maxY + 1.5}, ${outline.minX + outlineWidth * 0.3} ${outline.maxY + 1.5}, ${outline.minX + outlineWidth * 0.08} ${outline.maxY - outlineHeight * 0.11}
    C ${outline.minX - 1.5} ${outline.minY + outlineHeight * 0.7}, ${outline.minX - 1} ${outline.minY + outlineHeight * 0.34}, ${outline.minX + outlineWidth * 0.06} ${outline.minY + outlineHeight * 0.08} Z`;
  const bedPath = showBeforePhoto ? fallbackBedPath : maskSilhouettePath(planMask, fallbackBedPath);
  const miniMap = compact;
  const planItems = visiblePlacements.map((placement, index) => {
    const row = placement.row || 'middle';
    const rowIndex = rowSeen[row] || 0;
    rowSeen[row] = rowIndex + 1;
    const fallbackPos = plantingPlanPosition(placement, rowIndex, rowCounts[row] || 1, mask);
    const sourcePos = rectificationMatrix && typeof placement.groundX === 'number' && typeof placement.groundY === 'number'
      ? { x: placement.groundX, y: placement.groundY }
      : rectifyPoint({ x: placement.x || fallbackPos.x, y: placement.y || fallbackPos.y }, rectificationMatrix);
    const correctedPos = showBeforePhoto ? { x: placement.x || fallbackPos.x, y: placement.y || fallbackPos.y } : sourcePos;
    const pos = { x: clampNumber(correctedPos.x, 4, 96), y: clampNumber(correctedPos.y, 4, 96) };
    const plant = plantById.get(placement.plantId);
    return {
      placement,
      plant,
      pos,
      color: placementTone(placement.layer),
      textColor: placementTextTone(placement.layer),
    };
  });

  return (
    <section className="editorial-card overflow-hidden p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-app-primary">{title || (lang === 'zh' ? '平面种植图：按这个种' : 'Planting plan map: install from this')}</p>
          <h3 className="mt-1 max-w-2xl text-base font-semibold leading-6 text-app-text sm:text-lg">
            {subtitle || (lang === 'zh' ? '俯视点位、株数和间距一一对应植物清单' : 'Top-down positions, quantities, and spacing match the plant list')}
          </h3>
        </div>
        <span className="rounded-full border border-app-border/[0.10] bg-app-border/[0.04] px-3 py-1 text-xs font-semibold text-app-muted">
          {rectificationMatrix ? (lang === 'zh' ? '透视已校正' : 'Perspective corrected') : usePhotoBase || mask ? (lang === 'zh' ? '照片范围坐标' : 'Photo-area coordinates') : (lang === 'zh' ? '示意 fallback' : 'Fallback guide')}
        </span>
      </div>

      <div className={`grid gap-4 ${compact ? '' : 'lg:grid-cols-[1.15fr_.85fr]'}`}>
        <div className="overflow-hidden rounded-[1.35rem] border border-app-border/[0.10] bg-[linear-gradient(180deg,#fbfaf7_0%,#eef3e8_100%)] shadow-[inset_0_1px_0_rgb(255_255_255_/_0.72)]">
          <div className="flex items-center justify-between gap-3 border-b border-app-border/[0.08] bg-white/65 px-3 py-2">
            <span className="text-xs font-semibold text-app-text">
              {usePhotoBase ? (lang === 'zh' ? '照片点位图' : 'Photo placement map') : rectificationMatrix ? (lang === 'zh' ? '透视校正俯视图' : 'Perspective-corrected plan') : (lang === 'zh' ? '未校正范围示意图' : 'Uncorrected area diagram')}
            </span>
            <span className="text-[11px] font-semibold text-app-muted">
              {rectificationMatrix ? (lang === 'zh' ? '四点地面标定' : 'Four-point ground calibration') : (lang === 'zh' ? '仍含照片透视' : 'Photo perspective remains')}
            </span>
          </div>
          <div className="relative aspect-[5/3] overflow-hidden bg-[#f2f5ee]">
            {backgroundImage && showBeforePhoto && (
              <>
                <Image src={backgroundImage} alt={lang === 'zh' ? '用于校准的原始花园照片' : 'Original garden photo used for alignment'} fill unoptimized className="object-cover opacity-55 saturate-[.82]" />
                <div className="absolute inset-0 bg-white/30" />
              </>
            )}
            <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" role="img" aria-label={lang === 'zh' ? '照片校准种植点位图' : 'Photo-aligned planting map'}>
              <defs>
                <pattern id="mulch-grid" width="5" height="5" patternUnits="userSpaceOnUse">
                  <path d="M 5 0 L 0 0 0 5" fill="none" stroke="rgba(74,85,66,.12)" strokeWidth=".32" />
                </pattern>
                <pattern id="planting-texture" width="8" height="8" patternUnits="userSpaceOnUse">
                  <rect width="8" height="8" fill="#3f5f2e" />
                  <circle cx="1.2" cy="1.4" r=".65" fill="#e7ecd7" opacity=".42" />
                  <circle cx="5.8" cy="2.1" r=".9" fill="#78974a" opacity=".52" />
                  <circle cx="3.5" cy="5.8" r=".75" fill="#f6d14b" opacity=".28" />
                  <path d="M0 7 C2 5.8 4 7.8 8 6" stroke="#203719" strokeWidth=".35" opacity=".25" />
                </pattern>
                <filter id="plan-shadow" x="-20%" y="-20%" width="140%" height="140%">
                  <feDropShadow dx="0" dy="1.2" stdDeviation="1.8" floodColor="#24402b" floodOpacity=".18" />
                </filter>
              </defs>
              {!showBeforePhoto && (
                <>
                  <rect x="0" y="0" width="100" height="100" fill="#f2f5ee" />
                  <rect x="3.6" y="4.2" width="92.8" height="8.4" rx="2.8" fill="#e6e1d9" stroke="#c9c2b8" strokeWidth=".35" />
                  <text x="50" y="9.7" textAnchor="middle" className="fill-[#5f5b54] text-[3px] font-black">
                    {lang === 'zh' ? '后排参考侧（靠房屋/围栏）' : 'Back reference side (house/fence)'}
                  </text>
                  <rect x="3.6" y="88.2" width="92.8" height="7.2" rx="3.2" fill="#ddd2c2" stroke="#c3b39e" strokeWidth=".35" />
                  <text x="50" y="93.2" textAnchor="middle" className="fill-[#5f5b54] text-[3px] font-black">
                    {lang === 'zh' ? '前缘参考侧（靠路/草坪）' : 'Front reference side (path/lawn)'}
                  </text>
                  <rect x={clampNumber(outline.minX - 2, 2, 86)} y={clampNumber(outline.minY - 2, 14, 84)} width={clampNumber(outlineWidth + 4, 12, 94)} height={clampNumber(outlineHeight + 4, 10, 78)} rx="2.5" fill="#dce9d6" opacity=".42" stroke="#9fb79c" strokeDasharray="1.5 1.6" strokeWidth=".45" />
                </>
              )}
              {showBeforePhoto && (
                <>
                  <rect x="4" y="3.2" width="30" height="6" rx="1.4" fill="rgba(255,255,255,.82)" />
                  <text x="19" y="7.45" textAnchor="middle" className="fill-[#173b24] text-[3px] font-black">{lang === 'zh' ? '种植前原图' : 'Before photo'}</text>
                  <rect x="66" y="3.2" width="30" height="6" rx="1.4" fill="rgba(255,255,255,.82)" />
                  <text x="81" y="7.45" textAnchor="middle" className="fill-[#173b24] text-[3px] font-black">{lang === 'zh' ? '圈选种植区' : 'Selected bed'}</text>
                </>
              )}
              <path d={bedPath} fill={showBeforePhoto ? '#6fae4f' : 'url(#planting-texture)'} opacity={showBeforePhoto ? '.18' : '.88'} />
              <path d={bedPath} fill={showBeforePhoto ? 'none' : 'url(#mulch-grid)'} stroke={showBeforePhoto ? '#173b24' : '#41633f'} strokeWidth={showBeforePhoto ? '1.25' : '1'} filter="url(#plan-shadow)" opacity="1" />
              <path d={bedPath} fill="none" stroke="#ffffff" strokeDasharray="2.4 2.2" strokeWidth=".75" opacity={showBeforePhoto ? '.82' : '.78'} />
              {!showBeforePhoto && (['back', 'middle', 'front'] as const).map((row) => {
                const y = rowGuideY(outline, outlineHeight, row);
                const label = row === 'back'
                  ? (lang === 'zh' ? '后排 靠房屋' : 'Back row')
                  : row === 'front'
                    ? (lang === 'zh' ? '前缘 靠草坪/路边' : 'Front edge')
                    : (lang === 'zh' ? '中层 主花带' : 'Middle band');
                return (
                  <g key={row}>
                    <line x1={outline.minX + 1.2} y1={y} x2={outline.maxX - 1.2} y2={y} stroke="rgba(255,255,255,.78)" strokeDasharray={row === 'middle' ? '1.2 1.6' : '2.4 2.2'} strokeWidth={row === 'middle' ? '.46' : '.38'} />
                    <rect x={maskRowLabelX(outline)} y={y - 3.7} width={row === 'front' ? 23 : 18} height="5.4" rx="1.5" fill="rgba(255,255,255,.78)" stroke="rgba(23,59,36,.22)" strokeWidth=".2" />
                    <text x={maskRowLabelX(outline) + 1.4} y={y - 0.05} className="fill-[#173b24] text-[2.25px] font-black">
                      {label}
                    </text>
                  </g>
                );
              })}

              {!showBeforePhoto && planItems.map(({ placement, pos, color, textColor }) =>
                renderPlanRegion({ placement, pos, color, textColor })
              )}
            </svg>
          </div>
          {!miniMap && (
            <div className="grid grid-cols-2 gap-2 border-t border-app-border/[0.08] bg-white/70 px-3 py-3 sm:grid-cols-5">
              {planLegendItems(lang).map((item) => (
                <span key={item.label} className="inline-flex min-h-8 items-center gap-1.5 rounded-xl bg-app-border/[0.035] px-2 text-[11px] font-semibold text-app-muted">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-sm border border-black/10" style={{ backgroundColor: item.color }} />
                  {item.label}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className={`grid gap-2 ${compact ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-1'}`}>
          {!miniMap && (
            <div className="rounded-[1.1rem] border border-app-primary/15 bg-app-primary/[0.06] p-3 text-sm font-semibold leading-6 text-app-primary sm:col-span-2 lg:col-span-1">
              {lang === 'zh'
                ? rectificationMatrix ? '这张图已用四点地面标定消除主要透视，可用于判断相对种植位置；未输入真实尺度。' : '当前只是原图坐标示意，仍含透视。完成四点地面标定后才能得到可信的俯视相对位置。'
                : rectificationMatrix ? 'Four-point ground calibration removes the main perspective distortion for relative placement; no real-world scale is included.' : 'This still uses perspective photo coordinates. Complete four-point ground calibration for a reliable top-down layout.'}
            </div>
          )}
          {visiblePlacements.map((placement) => {
            const plant = plantById.get(placement.plantId);
            const display = plant ? getPlantDisplayCopy(plant, lang) : { name: placement.label, secondaryName: placement.plantId };
            const matureSpread = placement.matureSpreadCm || plant?.matureSpreadCm;
            const color = placementTone(placement.layer);
            const textColor = placementTextTone(placement.layer);
            return (
              <div key={`${placement.code}-${placement.plantId}-plan-legend`} className="rounded-[1.1rem] border border-app-border/[0.10] bg-white/[0.52] p-3 shadow-[inset_0_1px_0_rgb(255_255_255_/_0.62)]">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-black shadow-[0_8px_18px_rgb(0_0_0_/_0.08)]" style={{ backgroundColor: color, color: textColor }}>
                    {placement.code}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold leading-5 text-app-text">{display.name}</p>
                    <p className="truncate text-xs italic text-app-muted">{plant?.scientificName || display.secondaryName}</p>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-1.5 text-[11px] font-semibold text-app-muted">
                  <span className="rounded-xl bg-app-border/[0.05] px-2 py-1.5">{rowLabel(placement.row, lang)}</span>
                  <span className="rounded-xl bg-app-border/[0.05] px-2 py-1.5">{patternLabel(placement.plantingPattern, lang)}</span>
                  <span className="rounded-xl bg-app-border/[0.05] px-2 py-1.5">x{placement.quantity}</span>
                  <span className="rounded-xl bg-app-border/[0.05] px-2 py-1.5">{placement.spacingCm[0]}-{placement.spacingCm[1]}cm</span>
                  {matureSpread && <span className="col-span-2 rounded-xl bg-app-border/[0.05] px-2 py-1.5">{lang === 'zh' ? '成熟冠幅' : 'Mature spread'} {matureSpread[0]}-{matureSpread[1]}cm</span>}
                </div>
                <p className="mt-2 text-xs font-semibold leading-5 text-app-muted">{layerLabel(placement.layer, lang)}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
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

export function PlantingPhotoAnnotation({
  image,
  recommendations,
  placements,
  title,
  subtitle,
  compact = false,
}: {
  image?: string | null;
  recommendations: PlantRecommendation[];
  placements?: PlantPlacement[];
  title?: string;
  subtitle?: string;
  compact?: boolean;
}) {
  const [lang] = useLang();
  const plantById = new Map(recommendations.map((rec) => [rec.plant.id, rec.plant]));
  const visiblePlacements = (placements || []).filter((placement) => plantById.has(placement.plantId)).slice(0, 8);

  if (!image || visiblePlacements.length === 0) return null;

  return (
    <section className="editorial-card overflow-hidden p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-app-primary">
            {title || (lang === 'zh' ? '带标注的种植效果图' : 'Annotated planting render')}
          </p>
          <h3 className="mt-1 text-lg font-semibold text-app-text">
            {subtitle || (lang === 'zh' ? '只看种后氛围，不在效果图上定位' : 'Use for atmosphere, not exact placement')}
          </h3>
        </div>
        <span className="rounded-full border border-app-border/[0.10] bg-app-border/[0.04] px-3 py-1 text-xs font-semibold text-app-muted">
          {lang === 'zh' ? '视觉参考' : 'Visual reference'}
        </span>
      </div>
      <div className={`relative overflow-hidden rounded-2xl border border-app-border/[0.10] bg-app-border/[0.04] ${compact ? 'aspect-[4/3]' : 'aspect-[16/10]'}`}>
        <Image src={image} alt="Annotated planting reference" fill unoptimized className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/24 via-transparent to-black/18" />
        <div className="absolute left-3 top-3 max-w-[calc(100%-1.5rem)] rounded-full border border-white/30 bg-black/45 px-3 py-1 text-xs font-bold text-white backdrop-blur-md">
          {lang === 'zh' ? '效果图不做定位标注；位置以右侧平面图为准' : 'No placement pins on render; use the plan map for placement'}
        </div>
      </div>
      <div className="mt-3 rounded-2xl border border-app-border/[0.10] bg-app-border/[0.03] p-3">
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-app-text">
            {lang === 'zh' ? '参考建议' : 'Reference guidance'}
          </p>
          <span className="rounded-full border border-app-border/[0.10] bg-app-surface px-2.5 py-1 text-xs font-semibold text-app-muted">
            {lang === 'zh' ? '按平面图执行' : 'Install from plan'}
          </span>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {visiblePlacements.map((placement) => {
            const plant = plantById.get(placement.plantId);
            const displayName = plant ? getPlantDisplayCopy(plant, lang).name : placement.label;
            const color = placementTone(placement.layer);
            const textColor = placementTextTone(placement.layer);
            return (
              <div key={`${placement.code}-${placement.plantId}-guidance`} className="rounded-xl border border-app-border/[0.08] bg-app-surface px-3 py-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-black" style={{ backgroundColor: color, color: textColor }}>
                    {placement.code}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-app-text">{displayName}</p>
                    <p className="truncate text-[11px] font-semibold text-app-muted">
                      {layerLabel(placement.layer, lang)} / {rowLabel(placement.row, lang)}
                    </p>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-semibold text-app-muted">
                  <span className="rounded-lg bg-app-border/[0.05] px-2 py-1">x{placement.quantity}</span>
                  <span className="rounded-lg bg-app-border/[0.05] px-2 py-1">{placement.spacingCm[0]}-{placement.spacingCm[1]}cm</span>
                  <span className="rounded-lg bg-app-border/[0.05] px-2 py-1">
                    {lang === 'zh' ? '看右侧同编号' : 'match right-side code'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        {visiblePlacements.map((placement) => {
          const plant = plantById.get(placement.plantId);
          const displayName = plant ? getPlantDisplayCopy(plant, lang).name : placement.label;
          const color = placementTone(placement.layer);
          const textColor = placementTextTone(placement.layer);
          return (
            <div key={`${placement.code}-${placement.plantId}-legend`} className="flex shrink-0 items-center gap-2 rounded-full border border-app-border/[0.10] bg-app-border/[0.04] px-2.5 py-1.5 text-xs font-semibold text-app-text">
              <span className="flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-black" style={{ backgroundColor: color, color: textColor }}>
                {placement.code}
              </span>
              <span>{displayName}</span>
              <span className="text-app-muted">{rowLabel(placement.row, lang)} / x{placement.quantity}</span>
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-xs font-semibold leading-5 text-app-muted">
        {lang === 'zh'
          ? 'AI 效果图可能会改变植物外观或局部位置，所以这里不再叠加定位点；实际落位、株数和间距请按右侧照片校准图执行。'
          : 'AI renders may shift plant appearance or local positions, so placement pins are not overlaid here. Use the photo-aligned map for placement, counts, and spacing.'}
      </p>
    </section>
  );
}

function buildBoardExportSvg({
  lang,
  image,
  recommendations,
  placements,
  sceneAnalysis,
}: {
  lang: string;
  image?: string | null;
  recommendations: PlantRecommendation[];
  placements: PlantPlacement[];
  sceneAnalysis?: SceneAnalysis | null;
}) {
  const plantById = new Map(recommendations.map((rec) => [rec.plant.id, rec.plant]));
  const visible = placements.filter((placement) => plantById.has(placement.plantId)).slice(0, 8);
  const title = lang === 'zh' ? '花园种植方案板' : 'Garden planting board';
  const subtitle = lang === 'zh' ? '相对位置交底图 · 非 CAD 尺寸图' : 'Relative installation guide · not a CAD drawing';
  const house = sceneAnalysis?.orientation?.back || (lang === 'zh' ? '房子 / 墙' : 'House / wall');
  const path = sceneAnalysis?.orientation?.front || (lang === 'zh' ? '路 / 走道' : 'Path / walk');
  const planX = 44;
  const planY = 518;
  const planW = 465;
  const planH = 238;
  const bedPath = `M ${planX + 34} ${planY + 42}
    C ${planX + 126} ${planY + 12}, ${planX + 324} ${planY + 12}, ${planX + 428} ${planY + 44}
    C ${planX + 450} ${planY + 118}, ${planX + 418} ${planY + 194}, ${planX + 340} ${planY + 213}
    C ${planX + 232} ${planY + 238}, ${planX + 118} ${planY + 222}, ${planX + 42} ${planY + 190}
    C ${planX + 9} ${planY + 128}, ${planX + 12} ${planY + 78}, ${planX + 34} ${planY + 42} Z`;
  const rows = [
    { y: planY + 73, label: lang === 'zh' ? '后排' : 'Back' },
    { y: planY + 126, label: lang === 'zh' ? '中层' : 'Middle' },
    { y: planY + 181, label: lang === 'zh' ? '前缘' : 'Front' },
  ];
  const planItems = visible.map((placement, index) => {
    const row = placement.row || 'middle';
    const sameRow = visible.filter((item) => (item.row || 'middle') === row);
    const rowIndex = sameRow.findIndex((item) => item.code === placement.code && item.plantId === placement.plantId);
    const rowTotal = Math.max(1, sameRow.length);
    const rowY = row === 'back' ? planY + 75 : row === 'front' ? planY + 180 : planY + 128;
    const rowLeft = planX + 80;
    const rowRight = planX + planW - 82;
    const x = rowTotal === 1 ? planX + planW / 2 : rowLeft + ((rowRight - rowLeft) * rowIndex) / (rowTotal - 1);
    const metrics = placementRegionMetrics(placement);
    const color = placementTone(placement.layer);
    const display = plantById.get(placement.plantId);
    const name = display ? (lang === 'zh' ? display.displayNameZh || display.chineseName || display.commonName : display.displayNameEn || display.commonName) : placement.label;
    const itemY = 524 + index * 33;
    return `
      <g>
        <ellipse cx="${x}" cy="${rowY}" rx="${metrics.rx * 3.8}" ry="${metrics.ry * 3.6}" fill="${color}" opacity=".88" stroke="#fff" stroke-width="2"/>
        <circle cx="${x}" cy="${rowY}" r="18" fill="#fff" opacity=".92"/>
        <text x="${x}" y="${rowY + 7}" text-anchor="middle" font-family="Arial" font-size="20" font-weight="800" fill="#173b24">${escapeXml(placement.code)}</text>
        <text x="${x}" y="${rowY + metrics.ry * 3.6 + 22}" text-anchor="middle" font-family="Arial" font-size="12" font-weight="700" fill="#173b24">x${placement.quantity}</text>
      </g>
      <g>
        <circle cx="560" cy="${itemY - 4}" r="12" fill="${color}"/>
        <text x="560" y="${itemY + 1}" text-anchor="middle" font-family="Arial" font-size="12" font-weight="800" fill="${placementTextTone(placement.layer)}">${escapeXml(placement.code)}</text>
        <text x="582" y="${itemY - 8}" font-family="Arial" font-size="14" font-weight="800" fill="#173b24">${escapeXml(name)}</text>
        <text x="582" y="${itemY + 10}" font-family="Arial" font-size="12" fill="#5f6f64">x${placement.quantity} · ${escapeXml(rowLabel(placement.row, lang))} · ${placement.spacingCm[0]}-${placement.spacingCm[1]}cm</text>
      </g>`;
  }).join('');
  const spacing = visible.map((placement, index) => {
    const x = 552 + index * 82;
    const color = placementTone(placement.layer);
    return `
      <g>
        <circle cx="${x}" cy="830" r="14" fill="${color}"/>
        <text x="${x}" y="835" text-anchor="middle" font-family="Arial" font-size="13" font-weight="800" fill="${placementTextTone(placement.layer)}">${escapeXml(placement.code)}</text>
        <line x1="${x - 22}" y1="858" x2="${x + 22}" y2="858" stroke="#778272" stroke-width="2"/>
        <text x="${x}" y="878" text-anchor="middle" font-family="Arial" font-size="12" fill="#4d5b50">${placement.spacingCm[0]}-${placement.spacingCm[1]}cm</text>
      </g>`;
  }).join('');
  const visual = image?.startsWith('data:image')
    ? `<image href="${image}" x="44" y="82" width="1312" height="390" preserveAspectRatio="xMidYMid slice"/>`
    : `<rect x="44" y="82" width="1312" height="390" fill="#dfe9d7"/><text x="700" y="284" text-anchor="middle" font-family="Arial" font-size="30" font-weight="800" fill="#31543a">${lang === 'zh' ? '种后效果图区域' : 'Planted visual reference'}</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="950" viewBox="0 0 1400 950">
    <rect width="1400" height="950" fill="#f6f7f2"/>
    <rect x="24" y="24" width="1352" height="902" rx="24" fill="#ffffff"/>
    <text x="44" y="58" font-family="Arial" font-size="30" font-weight="900" fill="#173b24">${escapeXml(title)}</text>
    <text x="374" y="58" font-family="Arial" font-size="16" font-weight="700" fill="#647264">${escapeXml(subtitle)}</text>
    <clipPath id="boardVisual"><rect x="44" y="82" width="1312" height="390" rx="20"/></clipPath>
    <g clip-path="url(#boardVisual)">${visual}</g>
    <rect x="44" y="82" width="1312" height="390" rx="20" fill="none" stroke="#d7ded2" stroke-width="2"/>
    <rect x="44" y="496" width="465" height="322" rx="18" fill="#eef3e8" stroke="#d7ded2"/>
    <text x="60" y="524" font-family="Arial" font-size="18" font-weight="900" fill="#173b24">${lang === 'zh' ? '布局示意图（俯视）' : 'Top-down layout guide'}</text>
    <text x="${planX + planW / 2}" y="${planY + 20}" text-anchor="middle" font-family="Arial" font-size="14" font-weight="800" fill="#5d625a">${escapeXml(house)}</text>
    <path d="${bedPath}" fill="#6e553b" opacity=".18" stroke="#41633f" stroke-width="3"/>
    ${rows.map((row) => `<line x1="${planX + 44}" y1="${row.y}" x2="${planX + planW - 44}" y2="${row.y}" stroke="#ffffff" stroke-width="2" stroke-dasharray="8 8"/><text x="${planX + 58}" y="${row.y - 8}" font-family="Arial" font-size="12" font-weight="800" fill="#31543a">${escapeXml(row.label)}</text>`).join('')}
    ${planItems}
    <text x="${planX + planW / 2}" y="${planY + planH - 8}" text-anchor="middle" font-family="Arial" font-size="14" font-weight="800" fill="#5d625a">${escapeXml(path)}</text>
    <rect x="532" y="496" width="350" height="322" rx="18" fill="#f7f8f4" stroke="#d7ded2"/>
    <text x="552" y="524" font-family="Arial" font-size="18" font-weight="900" fill="#173b24">${lang === 'zh' ? '植物清单' : 'Plant list'}</text>
    <rect x="904" y="496" width="452" height="322" rx="18" fill="#f7f8f4" stroke="#d7ded2"/>
    <text x="924" y="524" font-family="Arial" font-size="18" font-weight="900" fill="#173b24">${lang === 'zh' ? '要点总结' : 'Key notes'}</text>
    <text x="924" y="560" font-family="Arial" font-size="15" fill="#4d5b50">${lang === 'zh' ? '高植物靠房子侧，中层主花居中，低矮植物沿路边。' : 'Tall plants sit toward the house; main blooms stay middle; low plants line the edge.'}</text>
    <text x="924" y="592" font-family="Arial" font-size="15" fill="#4d5b50">${lang === 'zh' ? '按 A-H 编号施工，效果图只作视觉参考。' : 'Install by A-H codes; the render is visual reference only.'}</text>
    <text x="924" y="624" font-family="Arial" font-size="15" fill="#4d5b50">${lang === 'zh' ? '间距为建议范围，可按现场微调。' : 'Spacing is a suggested range and can be adjusted on site.'}</text>
    <rect x="532" y="796" width="824" height="106" rx="18" fill="#eef3e8" stroke="#d7ded2"/>
    <text x="552" y="824" font-family="Arial" font-size="18" font-weight="900" fill="#173b24">${lang === 'zh' ? '种植间距参考' : 'Plant spacing reference'}</text>
    ${spacing}
  </svg>`;
}

export function GardenPlanBoard({
  image,
  photo,
  recommendations,
  placements,
  maskImage,
  seasonalVersions,
  selectedSeason,
  sceneAnalysis,
  onGenerateSeasons,
  isGeneratingSeasons = false,
  perspectiveCalibration,
}: {
  image?: string | null;
  photo?: string | null;
  recommendations: PlantRecommendation[];
  placements?: PlantPlacement[];
  maskImage?: string | null;
  seasonalVersions?: SeasonalPreviewVersion[];
  selectedSeason?: Season;
  sceneAnalysis?: SceneAnalysis | null;
  onGenerateSeasons?: () => void;
  isGeneratingSeasons?: boolean;
  perspectiveCalibration?: PerspectiveCalibration | null;
}) {
  const [lang] = useLang();
  const [exportError, setExportError] = useState<string | null>(null);
  const plantById = useMemo(() => new Map(recommendations.map((rec) => [rec.plant.id, rec.plant])), [recommendations]);
  const visiblePlacements = useMemo(
    () => (placements || []).filter((placement) => plantById.has(placement.plantId)).slice(0, 8),
    [placements, plantById]
  );
  const boardImage = image || photo || null;
  const selectedSeasonVersion = seasonalVersions?.find((version) => version.season === selectedSeason) || seasonalVersions?.[0] || null;

  const exportBoard = () => {
    setExportError(null);
    const svg = buildBoardExportSvg({
      lang,
      image: boardImage,
      recommendations,
      placements: visiblePlacements,
      sceneAnalysis,
    });
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new window.Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1400;
      canvas.height = 950;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        setExportError(lang === 'zh' ? '浏览器无法创建导出画布。' : 'The browser could not create an export canvas.');
        return;
      }
      ctx.fillStyle = '#f6f7f2';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      const link = document.createElement('a');
      link.download = `garden-plan-board-${new Date().toISOString().slice(0, 10)}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setExportError(lang === 'zh' ? '导出失败，请稍后重试。' : 'Export failed. Try again.');
    };
    img.src = url;
  };

  if (!maskImage || visiblePlacements.length === 0) {
    return (
      <section className="editorial-card p-5">
        <p className="text-sm font-semibold text-app-primary">{lang === 'zh' ? '方案板' : 'Plan board'}</p>
        <h3 className="mt-1 text-lg font-semibold text-app-text">{lang === 'zh' ? '先确认可种植范围' : 'Confirm the plantable area first'}</h3>
        <p className="mt-2 text-sm leading-6 text-app-muted">
          {lang === 'zh' ? '方案板需要可种植区域和 A/B/C 植物编号，才能生成完整的俯视交底图。' : 'The board needs a plantable area and A/B/C plant codes before it can build the layout guide.'}
        </p>
      </section>
    );
  }

  return (
    <section className="editorial-card overflow-hidden p-4 sm:p-5">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-app-primary">{lang === 'zh' ? '完整方案板' : 'Complete plan board'}</p>
          <h2 className="mt-1 text-xl font-semibold leading-7 text-app-text">
            {lang === 'zh' ? '效果图 + 俯视布局 + 清单 + 间距参考' : 'Render, top-down layout, plant list, and spacing guide'}
          </h2>
          <p className="mt-1 text-sm font-semibold leading-6 text-app-muted">
            {lang === 'zh' ? '这是相对位置交底图，不是 CAD 尺寸图；施工按编号和区域执行。' : 'This is a relative installation guide, not a CAD drawing. Install by code and region.'}
          </p>
        </div>
        <button type="button" onClick={exportBoard} className="btn-secondary justify-center">
          {lang === 'zh' ? '导出 PNG 方案板' : 'Export PNG board'}
        </button>
      </div>
      {exportError && <div className="status-error mb-4">{exportError}</div>}

      <div className="grid gap-4 xl:grid-cols-[1.08fr_.92fr]">
        <div className="grid gap-4">
          <div className="overflow-hidden rounded-2xl border border-app-border/[0.10] bg-app-border/[0.04]">
            <div className="relative aspect-[16/9] overflow-hidden bg-[#dfe9d7]">
              {boardImage ? (
                <Image src={boardImage} alt={lang === 'zh' ? '种后效果图或原图参考' : 'Planted render or source reference'} fill unoptimized className="object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center text-sm font-semibold text-app-muted">
                  {lang === 'zh' ? '等待生成种后效果图' : 'Waiting for planted render'}
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/28 via-transparent to-black/18" />
              <div className="absolute left-3 top-3 rounded-full border border-white/30 bg-black/45 px-3 py-1 text-xs font-bold text-white backdrop-blur-md">
                {image ? (lang === 'zh' ? '优化后效果图' : 'Optimized render') : (lang === 'zh' ? '原图校准参考' : 'Source-photo reference')}
              </div>
            </div>
          </div>
          <PlantingPlanMap
            recommendations={recommendations}
            placements={visiblePlacements}
            maskImage={maskImage}
            mode="layout"
            title={lang === 'zh' ? '布局示意图（俯视）' : 'Layout guide (top-down)'}
            subtitle={lang === 'zh' ? '按区域块和编号施工：上方靠房子，下方靠路/前缘' : 'Install by region blocks and codes: top is house side, bottom is front edge/path'}
            compact
            perspectiveCalibration={perspectiveCalibration}
          />
        </div>

        <div className="grid gap-4">
          <div className="rounded-2xl border border-app-border/[0.10] bg-app-border/[0.03] p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-app-primary">{lang === 'zh' ? '植物清单' : 'Plant list'}</p>
              <span className="rounded-full border border-app-border/[0.10] bg-app-surface px-2.5 py-1 text-xs font-semibold text-app-muted">{visiblePlacements.length}</span>
            </div>
            <div className="grid gap-2">
              {visiblePlacements.map((placement) => {
                const plant = plantById.get(placement.plantId);
                const display = plant ? getPlantDisplayCopy(plant, lang) : { name: placement.label, secondaryName: placement.plantId };
                const color = placementTone(placement.layer);
                const textColor = placementTextTone(placement.layer);
                return (
                  <div key={`${placement.code}-${placement.plantId}-board-list`} className="grid grid-cols-[2rem_1fr_auto] items-center gap-2 rounded-xl border border-app-border/[0.08] bg-app-surface px-3 py-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-black" style={{ backgroundColor: color, color: textColor }}>{placement.code}</span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-app-text">{display.name}</p>
                      <p className="truncate text-[11px] italic text-app-muted">{plant?.scientificName || display.secondaryName}</p>
                    </div>
                    <span className="text-right text-xs font-bold text-app-muted">x{placement.quantity}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-app-border/[0.10] bg-app-border/[0.03] p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-app-primary">{lang === 'zh' ? '季节效果参考' : 'Seasonal reference'}</p>
              {onGenerateSeasons && (
                <button type="button" onClick={onGenerateSeasons} disabled={isGeneratingSeasons} className="rounded-full border border-app-border/[0.10] bg-app-surface px-3 py-1 text-xs font-bold text-app-text">
                  {isGeneratingSeasons ? (lang === 'zh' ? '生成中' : 'Generating') : seasonalVersions?.length ? (lang === 'zh' ? '重新生成' : 'Regenerate') : (lang === 'zh' ? '生成四季' : 'Generate')}
                </button>
              )}
            </div>
            <div className="grid grid-cols-4 gap-2">
              {seasons.map((season) => {
                const version = seasonalVersions?.find((item) => item.season === season);
                const active = selectedSeasonVersion?.season === season;
                return (
                  <div key={season} className={`overflow-hidden rounded-xl border ${active ? 'border-app-primary' : 'border-app-border/[0.10]'} bg-app-surface`}>
                    <div className="relative aspect-[3/4] bg-[linear-gradient(135deg,#dfe9d7,#f7f8f4)]">
                      {version && <Image src={version.imageUrl} alt={`${season} preview`} fill unoptimized className="object-cover" />}
                    </div>
                    <p className="px-2 py-1 text-center text-[11px] font-bold text-app-text">{season === 'spring' ? (lang === 'zh' ? '春季' : 'Spring') : season === 'summer' ? (lang === 'zh' ? '初夏' : 'Summer') : season === 'fall' ? (lang === 'zh' ? '秋季' : 'Fall') : (lang === 'zh' ? '冬季' : 'Winter')}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-app-border/[0.10] bg-app-border/[0.03] p-4">
            <p className="mb-3 text-sm font-semibold text-app-primary">{lang === 'zh' ? '种植间距参考' : 'Spacing reference'}</p>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {visiblePlacements.map((placement) => {
                const color = placementTone(placement.layer);
                const textColor = placementTextTone(placement.layer);
                return (
                  <div key={`${placement.code}-spacing`} className="min-w-24 rounded-xl border border-app-border/[0.08] bg-app-surface px-3 py-2 text-center">
                    <span className="mx-auto flex h-8 w-8 items-center justify-center rounded-full text-xs font-black" style={{ backgroundColor: color, color: textColor }}>{placement.code}</span>
                    <p className="mt-1 text-xs font-bold text-app-text">{placement.spacingCm[0]}-{placement.spacingCm[1]}cm</p>
                    <p className="text-[10px] font-semibold text-app-muted">{patternLabel(placement.plantingPattern, lang)}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-app-primary/15 bg-app-primary/[0.06] p-4">
            <p className="text-sm font-semibold text-app-primary">{lang === 'zh' ? '要点总结' : 'Key notes'}</p>
            <ul className="mt-2 grid gap-1.5 text-sm font-semibold leading-6 text-app-muted">
              <li>{lang === 'zh' ? '高植物靠后，主花居中，低矮植物沿前缘。' : 'Tall plants go back, main blooms stay middle, low plants line the front edge.'}</li>
              <li>{lang === 'zh' ? '按 A/B/C 编号和区域块施工，效果图只看氛围。' : 'Install by A/B/C codes and region blocks; use the render for atmosphere only.'}</li>
              <li>{lang === 'zh' ? '间距为建议范围，现场可按苗木大小微调。' : 'Spacing is a suggested range and can be adjusted to actual plant size.'}</li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

function clampLabel(value: number) {
  return Math.min(92, Math.max(8, value));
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
          <div key={step} className="flex items-center gap-3 rounded-2xl border border-app-border/[0.10] bg-app-border/[0.03] p-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-app-primary/[0.10] text-xs font-semibold text-app-primary">{index + 1}</span>
            <span className="flex-1 text-sm font-medium text-app-text">{step}</span>
            <span className="h-2 w-16 overflow-hidden rounded-full bg-app-border/[0.10]">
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
        <span key={chip} className="rounded-full border border-app-border/[0.10] bg-app-border/[0.04] px-3 py-1.5 text-xs font-semibold text-app-muted">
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
        <span key={color} className="flex items-center gap-1.5 rounded-full border border-app-border/[0.10] bg-app-border/[0.04] px-2.5 py-1 text-xs font-semibold text-app-text">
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
  const recommendationById = new Map(recommendations.map((rec) => [rec.plant.id, rec]));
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
      reason: getPlantRecommendationReason(rec.plant, rec.reason, lang),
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
          <p className="text-sm font-semibold text-app-primary">{lang === 'zh' ? '照片辅助参考' : 'Photo reference only'}</p>
          <h3 className="mt-1 text-lg font-semibold text-app-text">{lang === 'zh' ? '看整体氛围，施工看平面图' : 'Use for atmosphere; install from the plan map'}</h3>
        </div>
        <span className="rounded-full border border-app-border/[0.10] bg-app-border/[0.04] px-3 py-1 text-xs font-semibold text-app-muted">{visiblePlacements.length} {t.studio.plants}</span>
      </div>
      <div className="relative mt-5 aspect-[4/3] overflow-hidden rounded-2xl border border-app-border/[0.10] bg-[linear-gradient(135deg,rgb(218_228_215),rgb(159_181_148))] sm:aspect-[16/10]">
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
                {plant ? getPlantDisplayCopy(plant, lang).name : placement.label} x{placement.quantity}
              </span>
            </div>
          );
        })}
      </div>
      {visiblePlacements.length > 0 && (
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {visiblePlacements.slice(0, 8).map((placement) => {
            const plant = plantById.get(placement.plantId);
            const rec = recommendationById.get(placement.plantId);
            const matureSpread = placement.matureSpreadCm || plant?.matureSpreadCm;
            return (
              <div key={`${placement.code}-note`} className="rounded-2xl border border-app-border/[0.10] bg-app-border/[0.03] p-3">
                <div className="mb-2 flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-app-primary text-xs font-black text-app-primary-contrast">{placement.code}</span>
                  <p className="min-w-0 flex-1 truncate text-xs font-bold text-app-text">{plant ? getPlantDisplayCopy(plant, lang).name : placement.label}</p>
                </div>
                <p className="text-[11px] font-semibold text-app-primary">
                  {layerLabel(placement.layer)} / x{placement.quantity} / {placement.spacingCm[0]}-{placement.spacingCm[1]}cm
                  {matureSpread ? ` / ${lang === 'zh' ? '冠幅' : 'spread'} ${matureSpread[0]}-${matureSpread[1]}cm` : ''}
                </p>
                <p className="mt-1 text-xs leading-5 text-app-muted">{plant && rec ? getPlantRecommendationReason(plant, placement.reason || rec.reason, lang) : placement.reason}</p>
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
              <span className="relative block overflow-hidden rounded-2xl border border-app-border/[0.10] bg-app-border/[0.04] transition-colors duration-200 group-hover:border-app-primary">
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

      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-app-border/[0.10] bg-[linear-gradient(135deg,rgb(243_246_239),rgb(220_230_218),rgb(248_248_245))]">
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
                    : 'border-app-border/[0.10] bg-app-border/[0.04] text-app-muted hover:bg-white'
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
    <span className="inline-flex items-center gap-1.5 rounded-full border border-app-border/[0.10] bg-app-border/[0.04] px-2.5 py-1 text-xs font-semibold text-app-text">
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
