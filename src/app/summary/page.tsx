'use client';

import { useEffect } from 'react';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Header from '@/components/Header';
import { IconGlyph, PageIntro } from '@/components/EditorialUI';
import { GardenBeforeAfter, LayeredGardenMap, PlantingPhotoAnnotation, PlantingPlanMap, VersionTimeline } from '@/components/GardenStudioVisuals';
import { useGardenStore } from '@/store/useGardenStore';
import { getClimateZoneLabel } from '@/lib/plants';
import { useLang, useT } from '@/lib/i18n';
import { createClient } from '@/lib/supabase/client';
import { uploadGardenAsset } from '@/lib/supabase/storage';
import { formatPlantSpacing, getPlantDisplayCopy } from '@/lib/plant-display';
import { buildGardenRenderPlan } from '@/lib/render-plan';
import type { Database } from '@/lib/supabase/types';
import type { GardenPreviewSourceType, GardenRenderPlan, PlantRecommendation, RenderCredibility } from '@/types';

const summaryCopy = {
  zh: {
    ready: '方案已生成',
    overview: '方案概览',
    visualPlan: '效果图：看整体氛围',
    plantingMap: '平面种植图：按这个种',
    plantingGuidance: '种植与养护',
    plantPalette: '植物清单',
    currentPlants: '现有植物',
    climate: '气候',
    plants: '植物',
    versions: '版本',
    aiSource: 'AI 方案来源',
    localSource: '本地规则方案',
    concept: '设计方向',
    waterPlan: '需水策略',
    maintenance: '维护强度',
    carePlan: '养护计划',
    plantingSteps: '种植步骤',
    noCare: '完成种植后保持深浇定根，并根据土壤湿度逐步降低浇水频率。',
    selectedPlantCount: '已保留植物',
    recommendedPlantCount: '推荐植物',
    savePlan: '保存方案',
    saved: '方案已保存',
    saveUnavailable: '保存需要先配置 Supabase 并登录账号。',
    saveFailed: '保存失败，请稍后重试。',
  },
  en: {
    ready: 'Plan ready',
    overview: 'Plan Overview',
    visualPlan: 'Render: overall atmosphere',
    plantingMap: 'Planting plan map: install from this',
    plantingGuidance: 'Planting & Care',
    plantPalette: 'Plant Palette',
    currentPlants: 'Current Plants',
    climate: 'Climate',
    plants: 'Plants',
    versions: 'Versions',
    aiSource: 'AI plan source',
    localSource: 'Local rule plan',
    concept: 'Design direction',
    waterPlan: 'Water strategy',
    maintenance: 'Maintenance',
    carePlan: 'Care plan',
    plantingSteps: 'Planting steps',
    noCare: 'After planting, water deeply for establishment and gradually reduce frequency based on soil moisture.',
    selectedPlantCount: 'selected existing plants',
    recommendedPlantCount: 'recommended plants',
    savePlan: 'Save plan',
    saved: 'Plan saved',
    saveUnavailable: 'Saving requires Supabase configuration and a signed-in account.',
    saveFailed: 'Save failed. Please try again.',
  },
};

function plantDisplayName(rec: PlantRecommendation, lang: string) {
  return getPlantDisplayCopy(rec.plant, lang).name;
}

type GardenPlanInsert = Database['public']['Tables']['garden_plans']['Insert'];
type SaveStatus = 'idle' | 'saving' | 'saved' | 'error' | 'unavailable';

function missingColumnFromSupabaseError(error: unknown) {
  const message = typeof error === 'object' && error && 'message' in error
    ? String((error as { message?: unknown }).message || '')
    : '';
  const code = typeof error === 'object' && error && 'code' in error
    ? String((error as { code?: unknown }).code || '')
    : '';
  if (code !== 'PGRST204' && !message.includes('schema cache') && !message.includes('column')) return null;
  return message.match(/'([^']+)' column/)?.[1] || message.match(/column ['"]?([a-zA-Z0-9_]+)['"]?/)?.[1] || null;
}

function supabaseErrorDetail(error: unknown) {
  if (!(typeof error === 'object' && error)) return String(error || '');
  const record = error as { message?: unknown; code?: unknown; status?: unknown; details?: unknown; hint?: unknown };
  return [record.code, record.status, record.message, record.details, record.hint]
    .filter(Boolean)
    .map(String)
    .join(' | ');
}

function isAuthOrPolicyError(error: unknown) {
  const detail = supabaseErrorDetail(error).toLowerCase();
  return (
    detail.includes('42501') ||
    detail.includes('401') ||
    detail.includes('403') ||
    detail.includes('jwt') ||
    detail.includes('row-level security') ||
    detail.includes('permission denied') ||
    detail.includes('not authenticated') ||
    detail.includes('auth')
  );
}

function pickPayload(source: Record<string, unknown>, keys: string[]) {
  return keys.reduce<Record<string, unknown>>((payload, key) => {
    if (key in source) payload[key] = source[key];
    return payload;
  }, {});
}

function omitPayload(source: Record<string, unknown>, keys: string[]) {
  const payload = { ...source };
  keys.forEach((key) => delete payload[key]);
  return payload;
}

export default function SummaryPage() {
  const router = useRouter();
  const {
    identifiedPlants,
    climateData,
    recommendations,
    selectedConcept,
    preferences,
    photoPreview,
    plantingMask,
    perspectiveCalibration,
    confirmedPlacements,
    location,
    previewImage,
    previewVersions,
    seasonalPreviewVersions,
    previewFeedback,
    gardenAnalysis,
    gardenInstalledAt,
    user,
    setUser,
    setGardenInstalledAt,
    setCurrentStep,
    reset,
  } = useGardenStore();
  const t = useT();
  const [lang] = useLang();
  const copy = summaryCopy[lang];
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  useEffect(() => { setCurrentStep(6); if (!climateData) router.push('/'); }, [climateData, router, setCurrentStep]);
  const handleStartOver = () => { reset(); router.push('/'); };
  const handleConfirmInstalled = () => {
    setGardenInstalledAt(new Date().toISOString());
  };
  const stripDataImages = <T,>(value: T): T =>
    JSON.parse(JSON.stringify(value, (_key, item) => (typeof item === 'string' && item.startsWith('data:image') ? '[stored-in-browser]' : item))) as T;

  if (!climateData) return null;
  const selectedPlants = identifiedPlants.filter((p) => p.selected);
  const zoneLabel = getClimateZoneLabel(climateData);
  const finalImage = previewVersions[0]?.imageUrl || previewImage;
  const visualRestoreMissing = !photoPreview && Boolean(finalImage || gardenAnalysis || recommendations.length);
  const visibleRecommendations = recommendations.slice(0, 8);
  const reportPlacements = confirmedPlacements.length ? confirmedPlacements : gardenAnalysis?.placements || [];
  const valueLabel = (value: string) => {
    const labels: Record<string, string> = {
      low: t.values.low,
      medium: t.values.medium,
      high: t.values.high,
      full: t.values.full,
      partial: t.values.partial,
      shade: t.values.shade,
    };
    return labels[value] || value;
  };
  const conceptText = selectedConcept
    ? ({
        'balanced-retreat': t.suggestions.concepts.balancedRetreat,
        'low-care-seasonal': t.suggestions.concepts.lowCareSeasonal,
        'flower-rich-habitat': t.suggestions.concepts.flowerRichHabitat,
      } as Record<string, { name: string; description: string }>)[selectedConcept.id]
    : null;
  const activeConceptName = conceptText?.name || selectedConcept?.name || t.summary.gardenDesignConcept;
  const activeConceptDescription = conceptText?.description || selectedConcept?.description || t.summary.tailoredPlan;
  const aiProviderLabel = gardenAnalysis?.provider === 'zhipu' ? 'BigModel' : copy.localSource;
  const previewSourceType = previewVersions[0]?.sourceType || null;
  const previewCredibility = previewVersions[0]?.credibility || (previewSourceType === 'image-edit' ? 'high' : 'low');
  const finalRenderPlan = previewVersions[0]?.renderPlan || buildGardenRenderPlan({
    user,
    photoPreview,
    maskImage: plantingMask,
    confirmedPlacements,
    location,
    climateData,
    sceneAnalysis: null,
    preferences,
    selectedConcept,
    identifiedPlants,
    recommendations,
    gardenAnalysis,
  });
  const handleSavePlan = async () => {
    const supabase = createClient();
    if (!supabase) {
      setSaveStatus('unavailable');
      setSaveMessage(copy.saveUnavailable);
      return;
    }

    setSaveStatus('saving');
    setSaveMessage(lang === 'zh' ? '正在保存方案...' : 'Saving plan...');
    try {
      const { data: { user: sessionUser }, error: userError } = await supabase.auth.getUser();
      const activeUser = sessionUser ? { id: sessionUser.id, email: sessionUser.email } : null;
      if (userError || !activeUser) {
        console.error('Supabase current user unavailable:', userError);
        setSaveStatus('unavailable');
        setSaveMessage(lang === 'zh' ? '保存需要重新登录。请先退出再登录，然后重新保存。' : 'Saving requires signing in again. Sign out, sign in, then save again.');
        return;
      }
      if (!user || user.id !== activeUser.id || user.email !== activeUser.email) setUser(activeUser);

      const safeUpload = async (dataUrl: string | null | undefined, kind: 'original' | 'preview') => {
        try {
          return await uploadGardenAsset({
            supabase,
            userId: activeUser.id,
            dataUrl,
            kind,
          });
        } catch (error) {
          console.error(`Garden ${kind} upload failed; saving plan without this image:`, error);
          return null;
        }
      };

      const savedPhotoRef = await safeUpload(photoPreview, 'original');
      const savedPreviewRef = await safeUpload(finalImage, 'preview');
      const savedPreviewVersions = previewVersions.map((version, index) => ({
        ...version,
        imageUrl:
          index === 0 && savedPreviewRef
            ? savedPreviewRef
            : version.imageUrl.startsWith('data:image')
              ? '[stored-in-browser]'
              : version.imageUrl,
      }));
      const savedSeasonalVersions = seasonalPreviewVersions.map((version) => ({
        ...version,
        imageUrl: version.imageUrl.startsWith('data:image') ? '[stored-in-browser]' : version.imageUrl,
      }));

      const planPayload: Record<string, unknown> = {
        user_id: activeUser.id,
        photo_url: savedPhotoRef,
        location_data: stripDataImages(location || {}),
        zip_code: location?.zipCode || null,
        city_name: location?.cityName || null,
        climate_data: stripDataImages(climateData),
        climate_zone: zoneLabel,
        preferences: stripDataImages(preferences || {}),
        scene_analysis: stripDataImages(gardenAnalysis?.sceneSummary ? { summary: gardenAnalysis.sceneSummary } : {}),
        design_concept: stripDataImages(selectedConcept || {}),
        garden_analysis: stripDataImages(gardenAnalysis || {}),
        planting_placements: stripDataImages(reportPlacements),
        identified_plants: stripDataImages(identifiedPlants),
        selected_plants: stripDataImages(selectedPlants),
        plant_recommendations: stripDataImages(recommendations),
        preview_image_url: savedPreviewRef,
        preview_source_type: previewSourceType,
        preview_versions: stripDataImages(savedPreviewVersions),
        seasonal_preview_versions: stripDataImages(savedSeasonalVersions),
        generation_status: finalImage ? 'generated' : 'draft',
        source_metadata: {
          imageStorage: savedPhotoRef || savedPreviewRef ? 'supabase-storage' : 'url',
          latestFeedback: previewFeedback,
          plantingMask: plantingMask ? 'confirmed-in-browser' : null,
          renderPlan: stripDataImages(finalRenderPlan),
        },
      };

      const insertWithColumnFallback = async (initialPayload: Record<string, unknown>, label: string) => {
        const payload = { ...initialPayload };
        for (let attempt = 0; attempt < 12; attempt += 1) {
          const { error } = await supabase.from('garden_plans').insert([payload as GardenPlanInsert]);
          if (!error) return null;
          if (isAuthOrPolicyError(error)) return error;

          const missingColumn = missingColumnFromSupabaseError(error);
          if (!missingColumn || missingColumn === 'user_id' || !(missingColumn in payload)) {
            console.warn(`Supabase garden plan save attempt "${label}" failed:`, error);
            return error;
          }

          console.warn(`Supabase garden_plans column "${missingColumn}" is missing; retrying "${label}" without it.`);
          delete payload[missingColumn];
        }
        return new Error(`Save attempt "${label}" exhausted column fallback retries.`);
      };

      const saveAttempts = [
        { label: 'full plan', payload: planPayload },
        {
          label: 'without generated preview metadata',
          payload: omitPayload(planPayload, [
            'preview_source_type',
            'preview_versions',
            'seasonal_preview_versions',
            'generation_status',
            'generation_error',
            'source_metadata',
          ]),
        },
        {
          label: 'core plan fields',
          payload: pickPayload(planPayload, [
            'user_id',
            'photo_url',
            'location_data',
            'zip_code',
            'city_name',
            'climate_data',
            'climate_zone',
            'preferences',
            'scene_analysis',
            'design_concept',
            'garden_analysis',
            'identified_plants',
            'plant_recommendations',
            'preview_image_url',
          ]),
        },
        {
          label: 'minimal plan fields',
          payload: pickPayload(planPayload, ['user_id', 'photo_url', 'climate_zone', 'preview_image_url']),
        },
        { label: 'user-owned empty plan', payload: { user_id: activeUser.id } },
      ];

      let saveError: unknown = null;
      for (const attempt of saveAttempts) {
        saveError = await insertWithColumnFallback(attempt.payload, attempt.label);
        if (!saveError) break;
        if (isAuthOrPolicyError(saveError)) break;
      }

      if (saveError) {
        console.error('Supabase garden plan save error:', saveError);
        if (isAuthOrPolicyError(saveError)) {
          const detail = supabaseErrorDetail(saveError);
          setSaveStatus('unavailable');
          setSaveMessage(
            lang === 'zh'
              ? `保存权限失败。请在项目 foijiwgajelqpypneyfy 的 SQL Editor 运行 src/lib/supabase-rls-repair.sql。错误详情：${detail}`
              : `Save permission failed. Run src/lib/supabase-rls-repair.sql in project foijiwgajelqpypneyfy. Error detail: ${detail}`
          );
        } else {
          setSaveStatus('error');
          setSaveMessage(`${copy.saveFailed} ${supabaseErrorDetail(saveError)}`);
        }
        return;
      }
      setSaveStatus('saved');
      setSaveMessage(copy.saved);
    } catch (error) {
      console.error('Garden plan save failed:', error);
      setSaveStatus('error');
      setSaveMessage(`${copy.saveFailed} ${supabaseErrorDetail(error)}`);
    }
  };

  return (
    <>
      <Header />
      <main className="page-shell animate-fade-in">
        <div className="page-container">
          <div className="mb-8 grid gap-5 lg:grid-cols-[1.2fr_.8fr] lg:items-end">
            <PageIntro eyebrow={copy.ready} title={t.summary.title} copy={t.summary.subtitle}>
              <div className="mt-5 flex flex-wrap gap-2">
                <SummaryPill label={copy.climate} value={zoneLabel} />
                <SummaryPill label={copy.plants} value={`${recommendations.length}`} />
                <SummaryPill label={copy.versions} value={`${Math.max(previewVersions.length, finalImage ? 1 : 0)}`} />
              </div>
            </PageIntro>
            <div className="editorial-card p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-app-primary/25 bg-app-primary/[0.15] text-app-primary">
                  <IconGlyph name="check" className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-app-primary">{copy.overview}</p>
                  <h2 className="mt-1 text-xl font-semibold leading-tight text-app-text">{activeConceptName}</h2>
                </div>
              </div>
              <p className="mt-4 text-sm leading-6 text-app-muted">{activeConceptDescription}</p>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <MetricBlock label={copy.waterPlan} value={selectedConcept?.waterUse ? valueLabel(selectedConcept.waterUse) : valueLabel(climateData.weather)} />
                <MetricBlock label={copy.maintenance} value={selectedConcept?.maintenance ? valueLabel(selectedConcept.maintenance) : valueLabel(preferences?.maintenance || 'medium')} />
              </div>
              {previewFeedback && (
                <p className="mt-4 rounded-2xl border border-app-primary/20 bg-app-primary/[0.12] px-3 py-2 text-sm font-semibold text-app-primary">
                  {t.summary.latestFeedback}: {previewFeedback.rating}
                </p>
              )}
            </div>
          </div>

          {visualRestoreMissing && (
            <div className="mb-6 rounded-2xl border border-app-border/[0.12] bg-app-border/[0.04] px-4 py-3">
              <p className="text-sm font-semibold text-app-text">{lang === 'zh' ? '部分图片需要恢复' : 'Some images need restoring'}</p>
              <p className="mt-1 text-sm leading-6 text-app-muted">
                {lang === 'zh'
                  ? '较大的上传图不会长期写入浏览器存储。方案数据仍可查看；如需重新生成精确效果图，请回到上传步骤。'
                  : 'Large uploaded images are not kept in browser storage. The plan data is still available; upload again to generate precise renders.'}
              </p>
            </div>
          )}

          <section className="mb-8 grid gap-5 xl:grid-cols-[1.45fr_.75fr]">
            <div>
              <SectionHeading title={copy.plantingMap} eyebrow={copy.plantingGuidance} />
              <PlantingPlanMap
                recommendations={recommendations}
                placements={reportPlacements}
                maskImage={plantingMask}
                backgroundImage={photoPreview}
                perspectiveCalibration={perspectiveCalibration}
                title={copy.plantingMap}
                subtitle={lang === 'zh' ? '照片坐标、株数和间距是种植执行依据' : 'Photo-aligned positions, quantities, and spacing are the installation guide'}
              />
            </div>
            <div className="space-y-5">
              <div>
                <SectionHeading title={t.summary.climateLocation} eyebrow={copy.overview} compact />
                <div className="editorial-card p-5">
                  <p className="text-2xl font-semibold text-app-text">{zoneLabel}</p>
                  <div className="mt-4 grid gap-2 text-sm font-medium text-app-muted">
                    <div className="flex items-center justify-between gap-3 border-b border-app-border/[0.10] pb-2">
                      <span>{t.suggestions.avg}</span>
                      <span className="text-app-text">{Math.round(climateData.avgTemp)}°F</span>
                    </div>
                    <div className="flex items-center justify-between gap-3 border-b border-app-border/[0.10] pb-2">
                      <span>{t.location.humidity}</span>
                      <span className="text-app-text">{climateData.humidity}%</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span>{copy.aiSource}</span>
                      <span className="text-app-text">{aiProviderLabel}</span>
                    </div>
                  </div>
                </div>
              </div>

              {selectedPlants.length > 0 && (
                <div>
                  <SectionHeading title={copy.currentPlants} eyebrow={`${selectedPlants.length} ${copy.selectedPlantCount}`} compact />
                  <div className="space-y-2">
                    {selectedPlants.slice(0, 4).map((plant) => (
                      <div key={plant.id} className="surface-card flex min-h-16 items-center gap-3 px-4 py-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-app-border/[0.10] bg-app-primary/[0.08] text-app-primary">
                          <IconGlyph name="leaf" className="h-5 w-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-app-text">{plant.commonName}</p>
                          <p className="truncate text-xs italic text-app-muted">{plant.scientificName}</p>
                        </div>
                        <span className="shrink-0 text-xs font-semibold text-app-primary">{Math.round(plant.score * 100)}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <RenderPlanMiniList renderPlan={finalRenderPlan} lang={lang} />
            </div>
          </section>

          <section className="mb-8">
            <SectionHeading title={copy.visualPlan} eyebrow={t.summary.designPreview} />
              {finalImage ? (
                <div className="space-y-3">
                  <PlantingPhotoAnnotation
                    image={finalImage}
                    recommendations={recommendations}
                    placements={reportPlacements}
                    title={lang === 'zh' ? '轻量标注效果图' : 'Lightly annotated render'}
                    subtitle={lang === 'zh' ? '用于看整体氛围；实际位置以平面种植图为准' : 'Use for atmosphere; install from the top-down plan'}
                  />
                  <GardenBeforeAfter before={photoPreview} after={finalImage} beforeLabel={t.summary.original} afterLabel={t.summary.finalPlan} compact />
                  {previewSourceType && <SummarySourceBadge sourceType={previewSourceType} credibility={previewCredibility} lang={lang} />}
                </div>
              ) : (
                <LayeredGardenMap recommendations={recommendations} concept={selectedConcept} placements={reportPlacements} backgroundImage={photoPreview} />
              )}
          </section>

          {gardenAnalysis && (
            <section className="mb-8 grid gap-5 lg:grid-cols-[.95fr_1.05fr]">
              <div>
                <SectionHeading title={copy.plantingSteps} eyebrow={gardenAnalysis.provider === 'zhipu' ? 'BigModel' : copy.localSource} compact />
                <div className="space-y-3">
                  {gardenAnalysis.plantingSteps.slice(0, 3).map((step, index) => (
                    <div key={step.title} className="surface-card grid grid-cols-[2.5rem_1fr] gap-3 p-4">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-app-primary text-sm font-bold text-app-primary-contrast">
                        {index + 1}
                      </span>
                      <span>
                        <span className="block text-sm font-semibold text-app-text">{step.title}</span>
                        <span className="mt-1 block text-sm leading-6 text-app-muted">{step.description}</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <SectionHeading title={copy.carePlan} eyebrow={copy.plantingGuidance} compact />
                <div className="grid gap-3 sm:grid-cols-2">
                  {(gardenAnalysis.careSchedule.length ? gardenAnalysis.careSchedule : [{ period: copy.carePlan, tasks: [copy.noCare] }]).slice(0, 4).map((item) => (
                    <div key={item.period} className="surface-card p-4">
                      <p className="text-sm font-semibold text-app-text">{item.period}</p>
                      <ul className="mt-3 space-y-2">
                        {item.tasks.slice(0, 3).map((task) => (
                          <li key={task} className="flex gap-2 text-sm leading-5 text-app-muted">
                            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-app-primary" />
                            <span>{task}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          <section className="mb-8">
            <SectionHeading title={copy.plantPalette} eyebrow={`${recommendations.length} ${copy.recommendedPlantCount}`} />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {visibleRecommendations.map((rec) => (
                <div key={rec.id} className="surface-card min-h-32 p-4">
                  {(() => {
                    const display = getPlantDisplayCopy(rec.plant, lang);
                    const spacing = formatPlantSpacing(rec.plant.spacingCm, lang);
                    return (
                      <>
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full border border-app-border/[0.10] bg-app-primary/[0.08] text-app-primary">
                      <IconGlyph name="leaf" className="h-4 w-4" />
                    </span>
                    <span className="rounded-full border border-app-primary/20 bg-app-primary/[0.12] px-2 py-1 text-xs font-semibold text-app-primary">
                      {Math.round(rec.matchScore)}%
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-app-text">{plantDisplayName(rec, lang)}</p>
                  <p className="mt-1 truncate text-xs text-app-muted">{display.secondaryName}</p>
                  <p className="mt-1 truncate text-xs italic text-app-muted">{rec.plant.scientificName}</p>
                  <p className="mt-3 line-clamp-2 text-xs leading-5 text-app-muted">{display.description}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-semibold text-app-muted">
                    <span className="rounded-full bg-app-border/[0.06] px-2 py-1">{valueLabel(rec.plant.waterNeeds)} {t.values.water}</span>
                    <span className="rounded-full bg-app-border/[0.06] px-2 py-1">{valueLabel(rec.plant.sunNeeds)}</span>
                    {spacing && <span className="rounded-full bg-app-border/[0.06] px-2 py-1">{spacing}</span>}
                  </div>
                      </>
                    );
                  })()}
                </div>
              ))}
            </div>
          </section>

          {previewVersions.length > 1 && (
            <div className="mb-8">
              <SectionHeading title={t.preview.versionTimeline} eyebrow={copy.versions} compact />
              <VersionTimeline versions={previewVersions} onSelect={() => undefined} />
            </div>
          )}

          <div className="bottom-action-bar">
            <button onClick={handleStartOver} className="btn-ghost">
              <IconGlyph name="refresh" />
              {t.common.startOver}
            </button>
            <div className="flex items-center gap-3">
              {saveStatus !== 'idle' && (
                <p className={`max-w-[18rem] text-sm font-semibold leading-5 ${saveStatus === 'saved' ? 'text-app-primary' : saveStatus === 'error' || saveStatus === 'unavailable' ? 'text-red-100' : 'text-app-muted'}`}>
                  {saveMessage || (saveStatus === 'saved' ? copy.saved : saveStatus === 'unavailable' ? copy.saveUnavailable : saveStatus === 'error' ? copy.saveFailed : 'Saving...')}
                </p>
              )}
              <button onClick={handleSavePlan} className="btn-secondary" disabled={saveStatus === 'saving'}>
                <IconGlyph name="file" />
                {copy.savePlan}
              </button>
              {gardenInstalledAt ? (
                <Link href="/assistant" className="btn-primary">
                  <IconGlyph name="leaf" />
                  {lang === 'zh' ? '打开养护周报' : 'Open care report'}
                </Link>
              ) : (
                <button onClick={handleConfirmInstalled} className="btn-primary">
                  <IconGlyph name="leaf" />
                  {lang === 'zh' ? '确认已种植完成' : 'Confirm garden is planted'}
                </button>
              )}
            </div>
          </div>
        </div>
      </main>
    </>
  );
}

function SummaryPill({ label, value }: { label: string; value: string }) {
  return (
    <span className="inline-flex min-h-10 items-center gap-2 rounded-full border border-app-border/[0.10] bg-app-border/[0.04] px-3 text-sm font-semibold text-app-muted">
      <span className="text-app-primary">{label}</span>
      <span className="text-app-text">{value}</span>
    </span>
  );
}

function MetricBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-app-border/[0.10] bg-app-border/[0.03] p-3">
      <p className="text-xs font-semibold text-app-muted">{label}</p>
      <p className="mt-1 truncate text-sm font-semibold text-app-text">{value}</p>
    </div>
  );
}

function SummarySourceBadge({
  sourceType,
  credibility,
  lang,
}: {
  sourceType: GardenPreviewSourceType;
  credibility: RenderCredibility;
  lang: string;
}) {
  const labels = {
    'image-edit': lang === 'zh' ? '种植后参考图：基于原图和遮罩改造' : 'Planted reference: edited from photo and mask',
    'text-to-image': lang === 'zh' ? '低可信概念参考：不作为最终施工图' : 'Low-confidence concept reference: not a final install guide',
    placeholder: lang === 'zh' ? '示意图：生图服务未完成' : 'Illustrative preview: image generation did not complete',
  } satisfies Record<GardenPreviewSourceType, string>;
  const credibilityLabel = {
    high: lang === 'zh' ? '高可信' : 'High confidence',
    medium: lang === 'zh' ? '中可信' : 'Medium confidence',
    low: lang === 'zh' ? '低可信' : 'Low confidence',
  } satisfies Record<RenderCredibility, string>;

  return (
    <div className="rounded-2xl border border-app-border/[0.10] bg-app-border/[0.04] px-4 py-3 text-sm font-semibold text-app-muted">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span>{labels[sourceType]}</span>
        <span className="rounded-full border border-app-border/[0.12] bg-app-surface px-2.5 py-1 text-xs text-app-text">
          {credibilityLabel[credibility]}
        </span>
      </div>
    </div>
  );
}

function RenderPlanMiniList({ renderPlan, lang }: { renderPlan: GardenRenderPlan; lang: string }) {
  if (!renderPlan.items.length) return null;

  return (
    <div>
      <SectionHeading
        title={lang === 'zh' ? '效果图对应植物' : 'Plants shown in render'}
        eyebrow={lang === 'zh' ? '真实植物数据库' : 'Real plant database'}
        compact
      />
      <div className="editorial-card p-4">
        <p className="mb-3 text-sm leading-6 text-app-muted">
          {lang === 'zh'
            ? 'AI 参考图只能围绕这些植物、数量、位置和间距生成；实际施工仍以布局图和清单为准。'
            : 'The AI reference is constrained to these plants, quantities, positions, and spacing; install from the layout and list.'}
        </p>
        <div className="space-y-2">
          {renderPlan.items.slice(0, 6).map((item) => (
            <div key={`${item.code}-${item.plantId}`} className="flex items-center gap-3 rounded-2xl border border-app-border/[0.10] bg-app-border/[0.03] p-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-app-primary text-xs font-bold text-app-primary-contrast">
                {item.code}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-app-text">
                  {lang === 'zh' && item.chineseName ? item.chineseName : item.commonName}
                </p>
                <p className="truncate text-xs italic text-app-muted">{item.scientificName}</p>
              </div>
              <span className="shrink-0 text-xs font-semibold text-app-muted">
                x{item.quantity}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SectionHeading({
  eyebrow,
  title,
  compact = false,
}: {
  eyebrow: string;
  title: string;
  compact?: boolean;
}) {
  return (
    <div className={compact ? 'mb-3' : 'mb-4'}>
      <p className="text-sm font-semibold text-app-primary">{eyebrow}</p>
      <h2 className={`${compact ? 'text-xl' : 'text-2xl sm:text-3xl'} mt-1 font-semibold leading-tight text-app-text`}>
        {title}
      </h2>
    </div>
  );
}
