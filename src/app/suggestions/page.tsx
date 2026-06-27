'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Header from '@/components/Header';
import PlantCard from '@/components/PlantCard';
import { ActionBar, IconGlyph, PageIntro } from '@/components/EditorialUI';
import MaskPainter from '@/components/MaskPainter';
import PerspectiveCalibrator from '@/components/PerspectiveCalibrator';
import { OneKeyButton, OneKeyCard } from '@/components/onekey';
import { BriefChips, PlantingPlanMap, PlantPalette } from '@/components/GardenStudioVisuals';
import { useGardenStore } from '@/store/useGardenStore';
import { createDesignConcepts } from '@/lib/design';
import { generatePlacementsFromMaskImage } from '@/lib/placement-engine';
import { generateRecommendations, getClimateZoneLabel } from '@/lib/plants';
import { useLang, useT } from '@/lib/i18n';
import type { DesignConcept, GardenAnalysisResponse, PlantPlacement, PlantRecommendation } from '@/types';

type PlanStage = 'concept' | 'mask' | 'placement';

export default function SuggestionsPage() {
  const router = useRouter();
  const {
    identifiedPlants,
    climateData,
    preferences,
    location,
    sceneAnalysis,
    photoPreview,
    recommendations,
    designConcepts,
    selectedConcept,
    plantingMask,
    perspectiveCalibration,
    confirmedPlacements,
    gardenAnalysis,
    setRecommendations,
    setDesignConcepts,
    setSelectedConcept,
    setPlantingMask,
    setPerspectiveCalibration,
    setConfirmedPlacements,
    setGardenAnalysis,
    setPreviewImage,
    setPreviewVersions,
    setSeasonalPreviewVersions,
    setSelectedSeason,
    setPreviewFeedback,
    setCurrentStep,
  } = useGardenStore();
  const [recs, setRecs] = useState<PlantRecommendation[]>(recommendations);
  const [concepts, setConcepts] = useState<DesignConcept[]>(designConcepts);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isPlanning, setIsPlanning] = useState(false);
  const [planningPlacements, setPlanningPlacements] = useState<PlantPlacement[]>(confirmedPlacements);
  const [planningError, setPlanningError] = useState<string | null>(null);
  const [stage, setStage] = useState<PlanStage>('concept');
  const analysisRequestedRef = useRef(false);
  const t = useT();
  const [lang] = useLang();

  useEffect(() => {
    setCurrentStep(4);
    if (!climateData) router.push('/location');
    else if (!preferences) router.push('/preferences');
  }, [climateData, preferences, router, setCurrentStep]);

  useEffect(() => {
    if (!climateData || !preferences) return;
    const selectedPlants = identifiedPlants.filter((p) => p.selected).map((p) => p.id);
    const generated = recs.length > 0 ? recs : generateRecommendations(climateData, selectedPlants, preferences);
    const generatedConcepts = concepts.length > 0 ? concepts : createDesignConcepts(preferences, generated, climateData, identifiedPlants);
    if (recs.length === 0) {
      setRecs(generated);
      setRecommendations(generated);
    }
    if (concepts.length === 0) {
      setConcepts(generatedConcepts);
      setDesignConcepts(generatedConcepts);
    }
    if (!selectedConcept && generatedConcepts[0]) setSelectedConcept(generatedConcepts[0]);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSelectConcept = (concept: DesignConcept) => {
    const nextConcepts = concepts.map((item) => ({ ...item, selected: item.id === concept.id }));
    const nextConcept = { ...concept, selected: true };
    analysisRequestedRef.current = false;
    setConcepts(nextConcepts);
    setDesignConcepts(nextConcepts);
    setSelectedConcept(nextConcept);
    setConfirmedPlacements([]);
    setPlanningPlacements([]);
    setGardenAnalysis(null);
    setPreviewImage(null);
    setPreviewVersions([]);
    setSeasonalPreviewVersions([]);
    setSelectedSeason('spring');
    setPreviewFeedback(null);
  };

  const handleContinue = () => {
    const placements = planningPlacements.length ? planningPlacements : confirmedPlacements;
    const activeConcept = selectedConcept || concepts.find((item) => item.selected) || concepts[0];
    if (!plantingMask) {
      setPlanningError(lang === 'zh' ? '请先在原图上圈选可种植区域。' : 'Paint the plantable area on the original photo first.');
      return;
    }
    if (!perspectiveCalibration || perspectiveCalibration.points.length !== 4) {
      setPlanningError(lang === 'zh' ? '请先完成四点地面标定，系统才能把透视照片转换为俯视相对位置。' : 'Complete the four-point ground calibration before generating a top-down relative layout.');
      return;
    }
    if (placements.length === 0) {
      setPlanningError(lang === 'zh' ? '还没有生成可确认的种植点位，请扩大圈选区域后重试。' : 'No planting placements were generated. Paint a larger plantable area and try again.');
      return;
    }
    if (!selectedConcept && activeConcept) setSelectedConcept(activeConcept);
    setConfirmedPlacements(placements);
    if (gardenAnalysis) setGardenAnalysis({ ...gardenAnalysis, placements });
    router.push('/preview');
  };

  const handleMaskChange = (mask: string | null) => {
    setPlantingMask(mask);
    setConfirmedPlacements([]);
    setPlanningPlacements([]);
    setPlanningError(null);
    setPreviewImage(null);
    setPreviewVersions([]);
    setSeasonalPreviewVersions([]);
    setPreviewFeedback(null);
  };

  const valueLabel = (value: string) => {
    const labels: Record<string, string> = {
      low: t.values.low,
      medium: t.values.medium,
      high: t.values.high,
      'low to medium': t.values.lowMedium,
      'water-wise': t.values.waterWise,
      moderate: t.values.moderate,
      green: t.values.green,
      purple: t.values.purple,
      white: t.values.white,
      pink: t.values.pink,
      yellow: t.values.yellow,
      blue: t.values.blue,
    };
    return labels[value] || value;
  };
  const conceptText = (concept: DesignConcept) => {
    const map: Record<string, { name: string; description: string }> = {
      'balanced-retreat': t.suggestions.concepts.balancedRetreat,
      'low-care-seasonal': t.suggestions.concepts.lowCareSeasonal,
      'flower-rich-habitat': t.suggestions.concepts.flowerRichHabitat,
    };
    return map[concept.id] || { name: concept.name, description: concept.description };
  };
  const activeConcept = selectedConcept || concepts.find((item) => item.selected) || concepts[0];

  useEffect(() => {
    if (!plantingMask || recs.length === 0 || !activeConcept) {
      if (!plantingMask) setPlanningPlacements([]);
      return;
    }

    let cancelled = false;
    const planPlacements = async () => {
      setIsPlanning(true);
      setPlanningError(null);
      try {
        const placements = await generatePlacementsFromMaskImage({
          maskImage: plantingMask,
          recommendations: recs,
          selectedConcept: activeConcept,
          perspectiveCalibration,
        });
        if (cancelled) return;
        setPlanningPlacements(placements);
        if (placements.length === 0) {
          setPlanningError(lang === 'zh' ? '圈选区域太小或 mask 无法解析，请重新圈选草坪、裸土或花圃区域。' : 'The selected area is too small or could not be read. Reselect the lawn, bare soil, or planting bed area.');
        }
      } catch (error) {
        console.error('Placement planning failed:', error);
        if (!cancelled) setPlanningError(lang === 'zh' ? '点位生成失败，请清除后重新圈选。' : 'Placement planning failed. Clear and repaint the area.');
      } finally {
        if (!cancelled) setIsPlanning(false);
      }
    };

    planPlacements();

    return () => {
      cancelled = true;
    };
  }, [activeConcept, lang, perspectiveCalibration, plantingMask, recs]);

  useEffect(() => {
    const activeConcept = selectedConcept || concepts.find((item) => item.selected) || concepts[0];
    if (!climateData || !preferences || recs.length === 0 || !activeConcept || gardenAnalysis || isAnalyzing || analysisRequestedRef.current) return;

    let cancelled = false;
    const requestAnalysis = async () => {
      analysisRequestedRef.current = true;
      setIsAnalyzing(true);
      try {
        const response = await fetch('/api/garden-analysis', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            photoPreview,
            location,
            climateData,
            sceneAnalysis,
            preferences,
            selectedConcept: activeConcept,
            identifiedPlants,
            recommendations: recs,
          }),
        });
        const result = (await response.json()) as GardenAnalysisResponse;
        if (!cancelled && result.analysis) setGardenAnalysis(result.analysis);
      } catch (error) {
        console.error('Garden analysis API error:', error);
      } finally {
        if (!cancelled) setIsAnalyzing(false);
      }
    };

    requestAnalysis();

    return () => {
      cancelled = true;
    };
  }, [
    climateData,
    concepts,
    gardenAnalysis,
    identifiedPlants,
    isAnalyzing,
    location,
    photoPreview,
    preferences,
    recs,
    sceneAnalysis,
    selectedConcept,
    setGardenAnalysis,
  ]);

  if (!climateData || !preferences) return null;
  const zoneLabel = getClimateZoneLabel(climateData);
  const visiblePlacements = planningPlacements.length ? planningPlacements : confirmedPlacements;

  return (
    <>
      <Header />
      <main className="page-shell animate-fade-in">
        <div className="flow-container">
        <PageIntro
          eyebrow={`Step 4 · ${stage === 'concept' ? '4A' : stage === 'mask' ? '4B' : '4C'}`}
          title={stage === 'concept' ? (lang === 'zh' ? '选择设计方案' : 'Choose a concept') : stage === 'mask' ? (lang === 'zh' ? '标记可种植区域' : 'Mark the planting area') : (lang === 'zh' ? '确认植物点位' : 'Confirm placement')}
          copy={stage === 'concept' ? t.suggestions.subtitle : stage === 'mask' ? (lang === 'zh' ? '只圈选允许改变的区域，保留房屋、路径、台阶和固定设施。' : 'Mark only the area that may change. Keep the house, paths, steps, and fixed features outside.') : (lang === 'zh' ? '校准地面透视，并确认 A/B/C 点位、数量与间距。' : 'Calibrate the ground plane, then confirm A/B/C positions, quantities, and spacing.')}
        />
        {stage === 'concept' && <>
        <div className="editorial-card mb-6 p-6">
          <p className="text-sm font-semibold text-app-primary">{t.suggestions.yourGardenClimate}</p>
          <p className="mt-1 text-2xl font-semibold text-app-text">{zoneLabel}</p>
          <div className="mt-3 flex flex-wrap gap-3 text-sm font-medium text-app-muted">
            <span>{Math.round(climateData.avgTemp)}°F {t.suggestions.avg}</span>
            <span>{climateData.humidity}% {t.location.humidity.toLowerCase()}</span>
            <span>{climateData.weather}</span>
          </div>
        </div>
        <div className="mb-6">
          <BriefChips preferences={preferences} climateData={climateData} />
        </div>

        <div className="mb-8">
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-app-primary">{lang === 'zh' ? '选择设计方向' : 'Choose a design direction'}</p>
              <h2 className="mt-1 text-2xl font-semibold leading-tight text-app-text">{lang === 'zh' ? '先定方案，再看植物' : 'Set the plan before the plant list'}</h2>
            </div>
            <span className="hidden rounded-full border border-app-border/[0.10] bg-app-border/[0.04] px-3 py-1 text-xs font-semibold text-app-muted sm:inline-flex">
              {concepts.length} {lang === 'zh' ? '个方案' : 'concepts'}
            </span>
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
          {concepts.map((concept, index) => (
            <button key={concept.id} onClick={() => handleSelectConcept(concept)} className="block w-full animate-stagger-up text-left" style={{ animationDelay: `${index * 55}ms` }}>
              <OneKeyCard interactive selected={(selectedConcept?.id || concepts.find((item) => item.selected)?.id) === concept.id} className="flex h-full flex-col p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-lg font-semibold text-app-text">{conceptText(concept).name}</p>
                    <p className="mt-2 text-sm leading-6 text-app-muted">{conceptText(concept).description}</p>
                  </div>
                  <span className="rounded-full border border-app-primary/20 bg-app-primary/[0.08] px-3 py-1 text-xs font-semibold text-app-primary">
                    {valueLabel(concept.waterUse)}
                  </span>
                </div>
                <div className="mt-auto flex flex-wrap gap-2 pt-4">
                  <span className="rounded-full border border-app-border/[0.10] bg-app-border/[0.04] px-3 py-1 text-xs font-semibold text-app-muted">{concept.style}</span>
                  <span className="rounded-full border border-app-border/[0.10] bg-app-border/[0.04] px-3 py-1 text-xs font-semibold text-app-muted">{valueLabel(concept.maintenance)} {t.values.care}</span>
                  {concept.palette.slice(0, 3).map((color) => (
                    <span key={color} className="rounded-full border border-app-border/[0.10] bg-app-border/[0.04] px-3 py-1 text-xs font-semibold text-app-muted">{valueLabel(color)}</span>
                  ))}
                </div>
                <div className="mt-4">
                  <PlantPalette colors={concept.palette} />
                </div>
              </OneKeyCard>
            </button>
          ))}
          </div>
        </div>
        </>}

        {stage === 'mask' && <div className="mb-8">
          <MaskPainter
            image={photoPreview}
            onMaskChange={handleMaskChange}
            labels={{
              title: lang === 'zh' ? '圈选可种植区域' : 'Lasso plantable area',
              helper: lang === 'zh' ? '沿草坪、裸土或花圃边缘圈选。不要包含房屋、路径、台阶、围栏和门窗。' : 'Trace the lawn, bare soil, or planting bed. Exclude the house, paths, steps, fences, doors, and windows.',
              clear: lang === 'zh' ? '清除重画' : 'Clear',
              brush: lang === 'zh' ? '按住拖动圈出整块区域' : 'Press and drag around the full area',
              ready: lang === 'zh' ? '圈选区域已生成' : 'Selected area ready',
            }}
          />
          {!plantingMask && <p className="mt-3 text-sm font-semibold text-app-muted">{lang === 'zh' ? '完成圈选后才能继续。' : 'Mark one planting area to continue.'}</p>}
        </div>}

        {stage === 'placement' && <div className="mb-8 grid gap-5 xl:grid-cols-[0.92fr_1.08fr]">
          <div className="space-y-4">
            <PerspectiveCalibrator
              image={photoPreview}
              value={perspectiveCalibration}
              onChange={setPerspectiveCalibration}
            />
            <div className="rounded-2xl border border-app-border/[0.10] bg-app-border/[0.04] px-4 py-3">
              <p className="text-sm font-semibold text-app-text">
                {lang === 'zh' ? '正确流程：Mask -> 植物规划 -> 图像编辑' : 'Correct flow: Mask -> Plant planning -> Image editing'}
              </p>
              <p className="mt-1 text-sm leading-6 text-app-muted">
                {lang === 'zh'
                  ? '系统会先在 mask 内生成 A/B/C/D 种植点位，确认后 Preview 才能生成高可信参考图。'
                  : 'The system first generates A/B/C/D placements inside the mask. Preview can create a high-confidence reference only after confirmation.'}
              </p>
            </div>
          </div>
          <div className="space-y-4">
            <PlantingPlanMap
              recommendations={recs}
              placements={visiblePlacements.length ? visiblePlacements : gardenAnalysis?.placements}
              maskImage={plantingMask}
              backgroundImage={photoPreview}
              perspectiveCalibration={perspectiveCalibration}
              title={lang === 'zh' ? '照片校准种植图：按这个种' : 'Photo-aligned planting map: install from this'}
              subtitle={lang === 'zh' ? '四点标定完成后，A/B/C 点位和圈选范围会从照片透视坐标展开为俯视坐标' : 'After four-point calibration, placements and the selected area are rectified from photo perspective into top-down coordinates.'}
            />
            {isPlanning && (
              <p className="mt-3 px-1 text-sm font-semibold text-app-muted">{lang === 'zh' ? '正在根据 mask 生成种植点位...' : 'Generating planting placements from the mask...'}</p>
            )}
            {planningError && (
              <div className="status-error mt-3">{planningError}</div>
            )}
          </div>
          {isAnalyzing && (
            <p className="mt-3 px-1 text-sm font-semibold text-app-muted">{lang === 'zh' ? 'AI 正在优化种植位置...' : 'AI is refining planting positions...'}</p>
          )}
        </div>}

        {stage === 'placement' && gardenAnalysis && (
          <div className="editorial-card mb-8 p-5">
            <p className="text-sm font-semibold text-app-primary">
              {gardenAnalysis.provider === 'zhipu'
                ? lang === 'zh' ? 'BigModel AI 种植方案' : 'BigModel AI planting plan'
                : lang === 'zh' ? '本地种植方案' : 'Local planting plan'}
            </p>
            <h2 className="mt-1 text-lg font-semibold text-app-text">{gardenAnalysis.designStrategy}</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  {gardenAnalysis.plantingSteps.slice(0, 3).map((step) => (
                <div key={step.title} className="rounded-2xl border border-app-border/[0.10] bg-app-border/[0.03] p-3">
                  <p className="text-sm font-bold text-app-text">{step.title}</p>
                  <p className="mt-1 text-xs leading-5 text-app-muted">{step.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {stage === 'placement' && <details className="mb-8 rounded-2xl border border-app-border/[0.10] bg-app-surface p-4">
          <summary className="cursor-pointer text-sm font-semibold text-app-text">{lang === 'zh' ? `查看植物详情（${recs.length}）` : `Plant details (${recs.length})`}</summary>
          <div className="mt-4 space-y-4">
            {recs.map((rec) => <PlantCard key={rec.id} plant={rec.plant} type="recommendation" showScore={false} />)}
          </div>
        </details>}
        <ActionBar>
          {stage === 'concept' ? <Link href="/preferences" className="btn-ghost"><IconGlyph name="arrow-left" />{t.common.back}</Link> : (
            <OneKeyButton variant="ghost" onClick={() => setStage(stage === 'placement' ? 'mask' : 'concept')}><IconGlyph name="arrow-left" />{t.common.back}</OneKeyButton>
          )}
          <OneKeyButton
            onClick={() => stage === 'concept' ? setStage('mask') : stage === 'mask' ? setStage('placement') : handleContinue()}
            disabled={stage === 'concept' ? (!selectedConcept && concepts.length === 0) : stage === 'mask' ? !plantingMask : (!perspectiveCalibration || visiblePlacements.length === 0)}
          >
            {stage === 'concept' ? (lang === 'zh' ? '使用此方案' : 'Use this concept') : stage === 'mask' ? (lang === 'zh' ? '确认区域' : 'Confirm area') : (lang === 'zh' ? '确认点位并预览' : 'Confirm placements')}
            <IconGlyph name="arrow-right" />
          </OneKeyButton>
        </ActionBar>
        </div>
      </main>
    </>
  );
}
