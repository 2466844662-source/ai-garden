'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Header from '@/components/Header';
import { ActionBar, IconGlyph, PageIntro } from '@/components/EditorialUI';
import LoadingSpinner from '@/components/LoadingSpinner';
import { OneKeyButton, OneKeyChoice, OneKeySheet } from '@/components/onekey';
import { BriefChips, GardenBeforeAfter, GardenPlanBoard, VersionTimeline } from '@/components/GardenStudioVisuals';
import { useGardenStore } from '@/store/useGardenStore';
import { createClient } from '@/lib/supabase/client';
import { useLang, useT } from '@/lib/i18n';
import { buildGardenRenderPlan } from '@/lib/render-plan';
import { generatePlacementsFromMaskImage } from '@/lib/placement-engine';
import type { GardenPreviewRequest, GardenPreviewResponse, GardenPreviewSourceType, GardenRenderPlan, PreviewFeedback, PreviewRating, RenderCredibility, Season } from '@/types';

const MAX_PREVIEW_GENERATIONS = 3;

export default function PreviewPage() {
  const router = useRouter();
  const {
    recommendations,
    preferences,
    selectedConcept,
    identifiedPlants,
    location,
    climateData,
    sceneAnalysis,
    photoPreview,
    plantingMask,
    perspectiveCalibration,
    confirmedPlacements,
    previewImage,
    previewVersions,
    seasonalPreviewVersions,
    selectedSeason,
    previewFeedback,
    gardenAnalysis,
    user,
    addPreviewVersion,
    setSeasonalPreviewVersions,
    setPreviewFeedback,
    setConfirmedPlacements,
    setCurrentStep,
  } = useGardenStore();
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStage, setGenerationStage] = useState(0);
  const [imageUrl, setImageUrl] = useState<string | null>(previewImage);
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackRating, setFeedbackRating] = useState<PreviewRating>('revise');
  const [feedbackReasons, setFeedbackReasons] = useState<string[]>([]);
  const [feedbackNotes, setFeedbackNotes] = useState('');
  const [generationError, setGenerationError] = useState<string | null>(null);
  const t = useT();
  const [lang] = useLang();
  const feedbackOptions = [
    t.preview.feedbackOptions.styleOff,
    t.preview.feedbackOptions.tooManyPlants,
    t.preview.feedbackOptions.colorsWrong,
    t.preview.feedbackOptions.budgetHigh,
    t.preview.feedbackOptions.moreNatural,
    t.preview.feedbackOptions.moreModern,
  ];
  const activeSourceType = previewVersions.find((version) => version.imageUrl === imageUrl)?.sourceType || previewVersions[0]?.sourceType || null;
  const activeVersion = previewVersions.find((version) => version.imageUrl === imageUrl) || previewVersions[0] || null;
  const activeRenderPlan = activeVersion?.renderPlan || buildGardenRenderPlan({
    user,
    photoPreview,
    maskImage: plantingMask,
    confirmedPlacements,
    location,
    climateData,
    sceneAnalysis,
    preferences,
    selectedConcept,
    identifiedPlants,
    recommendations,
    gardenAnalysis,
  });
  const activeCredibility = activeVersion?.credibility || (activeSourceType === 'image-edit' ? 'high' : 'low');
  const photoMissingAfterRestore = !photoPreview && (previewVersions.length > 0 || Boolean(previewImage));
  const missingRequiredPlan = recommendations.length === 0 || !selectedConcept || !plantingMask || confirmedPlacements.length === 0;

  useEffect(() => {
    setCurrentStep(5);
    if (recommendations.length === 0 || !selectedConcept) router.push('/suggestions');
    else if (!plantingMask || confirmedPlacements.length === 0) router.push('/suggestions');
  }, [confirmedPlacements.length, plantingMask, recommendations.length, selectedConcept, router, setCurrentStep]);

  useEffect(() => {
    const needsReplan = confirmedPlacements.some((placement) => !placement.reason.includes('Mask validated v2'));
    if (!plantingMask || recommendations.length === 0 || !selectedConcept || !needsReplan) return;

    let cancelled = false;
    const replanPlacements = async () => {
      try {
        const placements = await generatePlacementsFromMaskImage({
          maskImage: plantingMask,
          recommendations,
          selectedConcept,
          perspectiveCalibration,
        });
        if (!cancelled && placements.length > 0) setConfirmedPlacements(placements);
      } catch (error) {
        console.error('Preview placement replan failed:', error);
      }
    };

    replanPlacements();

    return () => {
      cancelled = true;
    };
  }, [confirmedPlacements, perspectiveCalibration, plantingMask, recommendations, selectedConcept, setConfirmedPlacements]);

  const buildPreviewRequest = (feedback?: PreviewFeedback | null, season?: Season): GardenPreviewRequest => ({
    user,
    photoPreview,
    maskImage: plantingMask,
    confirmedPlacements,
    perspectiveCalibration,
    location,
    climateData,
    sceneAnalysis,
    preferences,
    selectedConcept,
    identifiedPlants,
    recommendations,
    gardenAnalysis,
    feedback,
    season,
  });

  const requestGardenPreview = async (requestBody: GardenPreviewRequest): Promise<GardenPreviewResponse | null> => {
    try {
      const response = await fetch('/api/garden-preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });
      const result = (await response.json()) as GardenPreviewResponse;
      if (!response.ok) setGenerationError(result.error || 'Garden preview request failed.');
      return response.ok ? result : null;
    } catch (error) {
      console.error('Garden preview API error:', error);
      setGenerationError('Network error while generating the garden preview.');
      return null;
    }
  };

  const handleGenerate = async (feedback?: PreviewFeedback | null) => {
    if (!user && createClient()) {
      router.push('/auth?next=/preview');
      return;
    }
    if (!plantingMask || confirmedPlacements.length === 0) {
      setGenerationError(lang === 'zh' ? '请先回到植物规划页，圈选可种植区域并确认 A/B/C/D 点位。' : 'Go back to plant planning, paint the plantable area, and confirm A/B/C/D placements first.');
      return;
    }
    if (previewVersions.length >= MAX_PREVIEW_GENERATIONS) {
      setGenerationError(`Preview generation limit reached (${MAX_PREVIEW_GENERATIONS}). Start a new project to generate more.`);
      return;
    }
    setIsGenerating(true);
    setGenerationStage(0);
    setGenerationError(null);
    setSeasonalPreviewVersions([]);
    const activeFeedback = feedback || previewFeedback;
    setGenerationStage(1);
    const result = await requestGardenPreview(buildPreviewRequest(activeFeedback));
    setGenerationStage(2);
    const prompt = result?.prompt || 'Garden preview request failed before prompt generation.';
    const imageBase64 = result?.imageBase64 || null;
    const sourceType = result?.sourceType || 'placeholder';

    if (!imageBase64 || sourceType !== 'image-edit' || result?.credibility !== 'high') {
      setGenerationError(result?.error
        ? (lang === 'zh' ? `效果图生成失败：${result.error}。未扣除成功额度，可重试。` : `Preview generation failed: ${result.error}. No successful-image credit was used; you can retry.`)
        : (lang === 'zh' ? '未获得可信的原图编辑结果。方案与点位已保留，未扣除成功额度。' : 'No trusted source-photo edit was returned. Your plan and placements are saved, and no successful-image credit was used.'));
      setIsGenerating(false);
      return;
    }
    const nextImageUrl = `data:image/png;base64,${imageBase64}`;
    setImageUrl(nextImageUrl);
    addPreviewVersion({
      id: `${Date.now()}`,
      imageUrl: nextImageUrl,
      prompt,
      feedback: activeFeedback || undefined,
      sourceType,
      credibility: result?.credibility || (sourceType === 'image-edit' ? 'high' : 'low'),
      renderPlan: result?.renderPlan || buildGardenRenderPlan(buildPreviewRequest(activeFeedback)),
      createdAt: new Date().toISOString(),
    });
    setGenerationStage(3);
    setIsGenerating(false);
  };

  const handleContinue = () => router.push('/summary');

  const toggleReason = (reason: string) => {
    setFeedbackReasons((current) =>
      current.includes(reason) ? current.filter((item) => item !== reason) : [...current, reason]
    );
  };

  const submitFeedback = () => {
    const feedback: PreviewFeedback = {
      rating: feedbackRating,
      reasons: feedbackReasons,
      notes: feedbackNotes,
    };
    setPreviewFeedback(feedback);
    setSeasonalPreviewVersions([]);
    setShowFeedback(false);
    handleGenerate(feedback);
  };

  if (missingRequiredPlan) return null;

  return (
    <>
      <Header />
      <main className="page-shell animate-fade-in">
        <div className="flow-container">
        <PageIntro eyebrow="Step 5" title={t.preview.title} copy={t.preview.subtitle} />
        <div className="mb-6">
          <BriefChips preferences={preferences} />
        </div>
        {isGenerating && <LoadingSpinner
          message={t.preview.generating}
          subMessage={lang === 'zh' ? '请停留在此页面。失败不会消耗成功额度。' : 'Stay on this page. Failed attempts do not use a successful-image credit.'}
          steps={lang === 'zh'
            ? ['准备原始照片', '编辑圈选区域', '验证未修改区域', '保存结果']
            : ['Preparing source photo', 'Editing planted area', 'Verifying unchanged areas', 'Saving result']}
          currentStep={generationStage}
        />}
        {generationError && (
          <div className="status-error mb-5">
            {generationError}
          </div>
        )}
        {!isGenerating && (
          <div className="mb-6 space-y-5 animate-reveal">
            {photoMissingAfterRestore && (
              <RestoreNotice
                title={lang === 'zh' ? '原图需要重新上传' : 'Original photo needs to be restored'}
                copy={lang === 'zh'
                  ? '为了避免浏览器存储过大，较大的原图不会长期保存。你仍可查看已保存的方案信息，但再次精确改图前需要回到上传步骤。'
                  : 'Large uploaded images are not kept in browser storage. You can review the plan, but precise image edits need the photo uploaded again.'}
              />
            )}
            <GardenPlanBoard
              image={imageUrl}
              photo={photoPreview}
              recommendations={recommendations}
              placements={confirmedPlacements}
              maskImage={plantingMask}
              perspectiveCalibration={perspectiveCalibration}
              seasonalVersions={seasonalPreviewVersions}
              selectedSeason={selectedSeason}
              sceneAnalysis={sceneAnalysis}
            />
            <div className="editorial-card p-5">
              <p className="text-sm font-semibold text-app-primary">
                {lang === 'zh' ? '已确认的生成约束' : 'Confirmed render constraints'}
              </p>
              <h2 className="mt-1 text-xl font-semibold text-app-text">
                {lang === 'zh' ? '施工看方案板，效果图只作视觉参考' : 'Install from the board; use the render only as visual reference'}
              </h2>
              <div className="mt-4 grid gap-3 text-sm font-semibold text-app-muted sm:grid-cols-3">
                <div className="rounded-2xl border border-app-border/[0.10] bg-app-border/[0.03] p-3">
                  <span>{lang === 'zh' ? 'Mask' : 'Mask'}</span>
                  <p className="mt-1 text-app-primary">{plantingMask ? (lang === 'zh' ? '已使用' : 'Used') : (lang === 'zh' ? '缺失' : 'Missing')}</p>
                </div>
                <div className="rounded-2xl border border-app-border/[0.10] bg-app-border/[0.03] p-3">
                  <span>{lang === 'zh' ? '确认编号' : 'Confirmed codes'}</span>
                  <p className="mt-1 text-app-text">{confirmedPlacements.length}</p>
                </div>
                <div className="rounded-2xl border border-app-border/[0.10] bg-app-border/[0.03] p-3">
                  <span>{lang === 'zh' ? '交付类型' : 'Deliverable'}</span>
                  <p className="mt-1 text-app-text">{lang === 'zh' ? '相对位置交底图' : 'Relative installation board'}</p>
                </div>
              </div>
            </div>
          </div>
        )}
        {!isGenerating && imageUrl && (
          <div className="space-y-5 animate-reveal">
            <GardenBeforeAfter before={photoPreview} after={imageUrl} beforeLabel={t.preview.uploadedPhoto} afterLabel={t.preview.aiConcept} compact />
            {activeSourceType && (
              <PreviewSourceBadge
                sourceType={activeSourceType}
                credibility={activeCredibility}
                hasMask={Boolean(plantingMask)}
                lang={lang}
              />
            )}
            <RenderPlanSummary renderPlan={activeRenderPlan} lang={lang} compact />
          </div>
        )}
        {!isGenerating && !imageUrl && (
          <div className="editorial-card p-8 text-center sm:p-12" role="status">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-garden-100">
              <IconGlyph name="image" className="h-8 w-8 text-garden-600" />
            </div>
            <p className="mb-2 font-semibold text-app-text">{lang === 'zh' ? '确认后生成种植效果图' : 'Review, then generate your planted preview'}</p>
            <p className="mb-6 text-sm leading-6 text-app-muted">
              {lang === 'zh'
                ? '将使用原图、蒙版和已确认点位。今日最多 3 张成功效果图，OpenAI 为主供应商；生成失败不扣成功额度。'
                : 'Uses your source photo, mask, and confirmed placements. You can create up to 3 successful images today; OpenAI is the primary provider. Failed attempts do not use a credit.'}
            </p>
            <button onClick={() => handleGenerate()}
              className="btn-primary">
              {lang === 'zh' ? `生成效果图（剩余 ${MAX_PREVIEW_GENERATIONS - previewVersions.length} 张）` : `Generate preview (${MAX_PREVIEW_GENERATIONS - previewVersions.length} left)`}
            </button>
          </div>
        )}
        {!isGenerating && imageUrl && (
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {(['love', 'okay', 'revise'] as PreviewRating[]).map((rating) => (
              <OneKeyChoice
                key={rating}
                selected={previewFeedback?.rating === rating}
                onClick={() => {
                  const feedback: PreviewFeedback = { rating, reasons: [], notes: '' };
                  setPreviewFeedback(feedback);
                  if (rating === 'revise') setShowFeedback(true);
                }}
              >
                {rating === 'love' ? t.preview.looksGreat : rating === 'okay' ? t.preview.almostThere : t.preview.adjustDesign}
              </OneKeyChoice>
            ))}
          </div>
        )}
        <div className="mt-5">
          <VersionTimeline versions={previewVersions} onSelect={setImageUrl} />
        </div>
        <ActionBar>
          <Link href="/suggestions" className="btn-ghost">
            <IconGlyph name="arrow-left" />
            {t.common.back}
          </Link>
          <div className="flex flex-wrap justify-end gap-2">
            <OneKeyButton variant="secondary" onClick={() => imageUrl ? setShowFeedback(true) : handleGenerate()} disabled={isGenerating || previewVersions.length >= MAX_PREVIEW_GENERATIONS}>
              <IconGlyph name="refresh" />
              {imageUrl ? t.preview.regenerate : lang === 'zh' ? '生成种植后参考图' : 'Generate planted reference'} ({Math.max(0, MAX_PREVIEW_GENERATIONS - previewVersions.length)})
            </OneKeyButton>
          <OneKeyButton onClick={handleContinue}>
            {t.common.seeSummary}
            <IconGlyph name="arrow-right" />
          </OneKeyButton>
          </div>
        </ActionBar>
        </div>
        <OneKeySheet open={showFeedback} title={t.preview.feedbackTitle}>
          <div className="grid gap-2">
            {feedbackOptions.map((reason) => (
              <OneKeyChoice key={reason} selected={feedbackReasons.includes(reason)} onClick={() => toggleReason(reason)}>
                {reason}
              </OneKeyChoice>
            ))}
          </div>
          <label htmlFor="feedbackNotes" className="mt-4 block text-sm font-semibold text-app-text">
            {t.preview.extraRequest}
          </label>
          <textarea
            id="feedbackNotes"
            value={feedbackNotes}
            onChange={(event) => setFeedbackNotes(event.target.value)}
            className="input-field mt-2 min-h-24 resize-y"
            placeholder={t.preview.feedbackPlaceholder}
          />
          <div className="mt-4 flex justify-end gap-2">
            <OneKeyButton variant="ghost" onClick={() => setShowFeedback(false)}>{t.common.cancel}</OneKeyButton>
            <OneKeyButton onClick={submitFeedback} disabled={previewVersions.length >= MAX_PREVIEW_GENERATIONS}>{t.preview.generateNewVersion}</OneKeyButton>
          </div>
        </OneKeySheet>
      </main>
    </>
  );
}

function PreviewSourceBadge({
  sourceType,
  credibility,
  hasMask,
  lang,
}: {
  sourceType: GardenPreviewSourceType;
  credibility: RenderCredibility;
  hasMask: boolean;
  lang: string;
}) {
  const credibilityLabel = {
    high: lang === 'zh' ? '高可信' : 'High confidence',
    medium: lang === 'zh' ? '中可信' : 'Medium confidence',
    low: lang === 'zh' ? '低可信' : 'Low confidence',
  } satisfies Record<RenderCredibility, string>;
  const labels = {
    'image-edit': {
      title: lang === 'zh' ? '种植后参考图：基于原图改造' : 'Planted reference: edited from your photo',
      copy: lang === 'zh'
        ? 'AI 使用你的涂抹区域和结构化种植方案作为约束，尽量保留房屋、路径和硬景。'
        : 'AI uses your painted mask and structured planting plan as constraints while preserving hardscape and structure.',
      tone: 'border-app-primary/25 bg-app-primary/[0.08] text-app-primary',
    },
    'text-to-image': {
      title: lang === 'zh' ? '低可信概念参考' : 'Low-confidence concept reference',
      copy: lang === 'zh'
        ? '这张图仍使用植物清单约束，但不是严格的原图改造，不能作为最终施工参考。'
        : 'This image is still constrained by the plant list, but it is not a precise edit of the source photo.',
      tone: 'border-amber-500/25 bg-amber-500/[0.08] text-app-warning',
    },
    placeholder: {
      title: lang === 'zh' ? '示意图' : 'Illustrative preview',
      copy: lang === 'zh'
        ? '当前未配置或未成功调用图像生成服务，此图只用于展示版式和方案方向。'
        : 'Image generation is not configured or did not complete. This image only illustrates the plan direction.',
      tone: 'border-app-border/[0.12] bg-app-border/[0.05] text-app-muted',
    },
  } satisfies Record<GardenPreviewSourceType, { title: string; copy: string; tone: string }>;
  const meta = labels[sourceType];

  return (
    <div className={`rounded-2xl border px-4 py-3 ${meta.tone}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold">{meta.title}</p>
        <span className="rounded-full border border-current/20 px-2.5 py-1 text-xs font-semibold">
          {credibilityLabel[credibility]} / {hasMask ? (lang === 'zh' ? '已使用遮罩' : 'mask used') : (lang === 'zh' ? '未使用遮罩' : 'no mask')}
        </span>
      </div>
      <p className="mt-1 text-sm leading-6 text-app-muted">{meta.copy}</p>
    </div>
  );
}

function RenderPlanSummary({
  renderPlan,
  lang,
  compact = false,
}: {
  renderPlan: GardenRenderPlan;
  lang: string;
  compact?: boolean;
}) {
  const layerLabel = (layer: string) => {
    const zh: Record<string, string> = {
      background: '后排',
      focal: '焦点',
      main: '主层',
      mid: '中层',
      edge: '边缘',
      groundcover: '地被',
    };
    const en: Record<string, string> = {
      background: 'Back',
      focal: 'Focal',
      main: 'Main',
      mid: 'Mid',
      edge: 'Edge',
      groundcover: 'Groundcover',
    };
    return (lang === 'zh' ? zh : en)[layer] || layer;
  };
  const items = compact ? renderPlan.items.slice(0, 6) : renderPlan.items;

  if (!items.length) return null;

  return (
    <section className="editorial-card p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-app-primary">
            {lang === 'zh' ? '图片对应的真实植物清单' : 'Real plants used in this image'}
          </p>
          <p className="mt-1 text-xs font-semibold text-app-muted">
            {lang === 'zh' ? 'AI 只能按这些植物、数量和点位生成参考图' : 'AI is constrained to these plants, quantities, and placements'}
          </p>
        </div>
        <span className="rounded-full border border-app-border/[0.10] bg-app-border/[0.04] px-3 py-1 text-xs font-semibold text-app-muted">
          {renderPlan.items.length}
        </span>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {items.map((item) => (
          <div key={`${item.code}-${item.plantId}`} className="rounded-2xl border border-app-border/[0.10] bg-app-border/[0.03] p-3">
            <div className="flex items-start gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-app-primary text-xs font-bold text-app-primary-contrast">
                {item.code}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-app-text">
                  {lang === 'zh' && item.chineseName ? item.chineseName : item.commonName}
                </p>
                <p className="truncate text-[11px] italic text-app-muted">{item.scientificName}</p>
              </div>
            </div>
            <p className="mt-2 text-xs font-semibold text-app-muted">
              {layerLabel(item.layer)} / x{item.quantity} / {item.spacingCm[0]}-{item.spacingCm[1]}cm / {item.matureSpreadCm[0]}-{item.matureSpreadCm[1]}cm
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

function RestoreNotice({ title, copy }: { title: string; copy: string }) {
  return (
    <div className="rounded-2xl border border-app-border/[0.12] bg-app-border/[0.04] px-4 py-3">
      <p className="text-sm font-semibold text-app-text">{title}</p>
      <p className="mt-1 text-sm leading-6 text-app-muted">{copy}</p>
    </div>
  );
}
