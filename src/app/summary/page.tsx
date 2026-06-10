'use client';

import { useEffect } from 'react';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Header from '@/components/Header';
import { IconGlyph, PageIntro } from '@/components/EditorialUI';
import { GardenBeforeAfter, LayeredGardenMap, VersionTimeline } from '@/components/GardenStudioVisuals';
import { useGardenStore } from '@/store/useGardenStore';
import { getClimateZoneLabel } from '@/lib/plants';
import { useLang, useT } from '@/lib/i18n';
import { createClient } from '@/lib/supabase/client';
import { uploadGardenAsset } from '@/lib/supabase/storage';
import type { PlantRecommendation } from '@/types';

const summaryCopy = {
  zh: {
    ready: '方案已生成',
    overview: '方案概览',
    visualPlan: '视觉方案',
    plantingMap: '俯视种植位置',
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
    visualPlan: 'Visual Plan',
    plantingMap: 'Top-Down Planting Map',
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

function plantDisplayName(rec: PlantRecommendation) {
  return rec.plant.chineseName || rec.plant.commonName;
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
    location,
    previewImage,
    previewVersions,
    seasonalPreviewVersions,
    previewFeedback,
    gardenAnalysis,
    user,
    setCurrentStep,
    reset,
  } = useGardenStore();
  const t = useT();
  const [lang] = useLang();
  const copy = summaryCopy[lang];
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error' | 'unavailable'>('idle');

  useEffect(() => { setCurrentStep(7); if (!climateData) router.push('/'); else if (previewVersions.length === 0 && !previewImage) router.push('/preview'); }, [climateData, previewVersions.length, previewImage, router, setCurrentStep]);
  const handleStartOver = () => { reset(); router.push('/'); };
  const stripDataImages = <T,>(value: T): T =>
    JSON.parse(JSON.stringify(value, (_key, item) => (typeof item === 'string' && item.startsWith('data:image') ? '[stored-in-browser]' : item))) as T;

  if (!climateData) return null;
  const selectedPlants = identifiedPlants.filter((p) => p.selected);
  const zoneLabel = getClimateZoneLabel(climateData);
  const finalImage = previewVersions[0]?.imageUrl || previewImage;
  const visibleRecommendations = recommendations.slice(0, 8);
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
  const handleSavePlan = async () => {
    const supabase = createClient();
    if (!supabase || !user) {
      setSaveStatus('unavailable');
      return;
    }

    setSaveStatus('saving');
    try {
      const savedPhotoRef = await uploadGardenAsset({
        supabase,
        userId: user.id,
        dataUrl: photoPreview,
        kind: 'original',
      });
      const savedPreviewRef = await uploadGardenAsset({
        supabase,
        userId: user.id,
        dataUrl: finalImage,
        kind: 'preview',
      });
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

      const { error } = await supabase.from('garden_plans').insert([{
        user_id: user.id,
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
        planting_placements: stripDataImages(gardenAnalysis?.placements || []),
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
        },
      }]);

      setSaveStatus(error ? 'error' : 'saved');
    } catch {
      setSaveStatus('error');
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

          <section className="mb-8 grid gap-5 xl:grid-cols-[1.45fr_.75fr]">
            <div>
              <SectionHeading title={copy.visualPlan} eyebrow={t.summary.designPreview} />
              {finalImage ? (
                <GardenBeforeAfter before={photoPreview} after={finalImage} beforeLabel={t.summary.original} afterLabel={t.summary.finalPlan} compact />
              ) : (
                <div className="editorial-card flex min-h-[360px] items-center justify-center p-8 text-center">
                  <p className="text-sm font-semibold text-app-muted">{t.preview.notAvailable}</p>
                </div>
              )}
            </div>
            <div className="space-y-5">
              <div>
                <SectionHeading title={t.summary.climateLocation} eyebrow={copy.overview} compact />
                <div className="editorial-card p-5">
                  <p className="text-2xl font-semibold text-app-text">{zoneLabel}</p>
                  <div className="mt-4 grid gap-2 text-sm font-medium text-app-muted">
                    <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-2">
                      <span>{t.suggestions.avg}</span>
                      <span className="text-app-text">{Math.round(climateData.avgTemp)}°F</span>
                    </div>
                    <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-2">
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
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/10 text-app-primary">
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
            </div>
          </section>

          <section className="mb-8">
            <SectionHeading title={copy.plantingMap} eyebrow={copy.plantingGuidance} />
            <LayeredGardenMap recommendations={recommendations} concept={selectedConcept} placements={gardenAnalysis?.placements} backgroundImage={photoPreview} />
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
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/10 text-app-primary">
                      <IconGlyph name="leaf" className="h-4 w-4" />
                    </span>
                    <span className="rounded-full border border-app-primary/20 bg-app-primary/[0.12] px-2 py-1 text-xs font-semibold text-app-primary">
                      {Math.round(rec.matchScore)}%
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-app-text">{plantDisplayName(rec)}</p>
                  <p className="mt-1 truncate text-xs italic text-app-muted">{rec.plant.scientificName}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-semibold text-app-muted">
                    <span className="rounded-full bg-white/10 px-2 py-1">{valueLabel(rec.plant.waterNeeds)} {t.values.water}</span>
                    <span className="rounded-full bg-white/10 px-2 py-1">{valueLabel(rec.plant.sunNeeds)}</span>
                  </div>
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
                <p className={`hidden text-sm font-semibold sm:block ${saveStatus === 'saved' ? 'text-app-primary' : saveStatus === 'error' || saveStatus === 'unavailable' ? 'text-red-100' : 'text-app-muted'}`}>
                  {saveStatus === 'saved' ? copy.saved : saveStatus === 'unavailable' ? copy.saveUnavailable : saveStatus === 'error' ? copy.saveFailed : 'Saving...'}
                </p>
              )}
              <button onClick={handleSavePlan} className="btn-secondary" disabled={saveStatus === 'saving'}>
                <IconGlyph name="file" />
                {copy.savePlan}
              </button>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}

function SummaryPill({ label, value }: { label: string; value: string }) {
  return (
    <span className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.08] px-3 text-sm font-semibold text-app-muted backdrop-blur-xl">
      <span className="text-app-primary">{label}</span>
      <span className="text-app-text">{value}</span>
    </span>
  );
}

function MetricBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/[0.10] bg-white/[0.06] p-3">
      <p className="text-xs font-semibold text-app-muted">{label}</p>
      <p className="mt-1 truncate text-sm font-semibold text-app-text">{value}</p>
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
