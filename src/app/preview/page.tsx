'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Header from '@/components/Header';
import { ActionBar, IconGlyph, PageIntro } from '@/components/EditorialUI';
import LoadingSpinner from '@/components/LoadingSpinner';
import { OneKeyButton, OneKeyChoice, OneKeySheet } from '@/components/onekey';
import { BriefChips, GardenBeforeAfter, LayeredGardenMap, SeasonTimeline, VersionTimeline } from '@/components/GardenStudioVisuals';
import { seasons } from '@/lib/seasons';
import { useGardenStore } from '@/store/useGardenStore';
import { useT } from '@/lib/i18n';
import type { GardenPreviewRequest, GardenPreviewResponse, PreviewFeedback, PreviewRating, Season, SeasonalPreviewVersion } from '@/types';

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
    previewImage,
    previewVersions,
    seasonalPreviewVersions,
    selectedSeason,
    previewFeedback,
    gardenAnalysis,
    user,
    addPreviewVersion,
    setSeasonalPreviewVersions,
    setSelectedSeason,
    setPreviewFeedback,
    setCurrentStep,
  } = useGardenStore();
  const [isGenerating, setIsGenerating] = useState(false);
  const [isGeneratingSeasons, setIsGeneratingSeasons] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(previewImage);
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackRating, setFeedbackRating] = useState<PreviewRating>('revise');
  const [feedbackReasons, setFeedbackReasons] = useState<string[]>([]);
  const [feedbackNotes, setFeedbackNotes] = useState('');
  const [generationError, setGenerationError] = useState<string | null>(null);
  const t = useT();
  const feedbackOptions = [
    t.preview.feedbackOptions.styleOff,
    t.preview.feedbackOptions.tooManyPlants,
    t.preview.feedbackOptions.colorsWrong,
    t.preview.feedbackOptions.budgetHigh,
    t.preview.feedbackOptions.moreNatural,
    t.preview.feedbackOptions.moreModern,
  ];

  useEffect(() => {
    setCurrentStep(7);
    if (recommendations.length === 0 || !selectedConcept) router.push('/suggestions');
  }, [recommendations, selectedConcept, router, setCurrentStep]);

  const createPlaceholderImage = (version: number, feedback?: PreviewFeedback | null) => {
    const style = selectedConcept?.style || preferences?.style || t.preview.title;
    const colors = selectedConcept?.palette?.slice(0, 3).join(' / ') || 'green / purple / white';
    const note = feedback?.reasons?.[0] || t.preview.aiConcept;
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="1024" height="768" viewBox="0 0 1024 768">
        <defs>
          <linearGradient id="sky" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stop-color="#ecfdf5"/>
            <stop offset="100%" stop-color="#a7f3d0"/>
          </linearGradient>
        </defs>
        <rect width="1024" height="768" fill="url(#sky)"/>
        <rect y="488" width="1024" height="280" fill="#d1fae5"/>
        <path d="M0 530 C180 450 300 560 470 490 C650 420 780 500 1024 430 L1024 768 L0 768 Z" fill="#047857" opacity="0.34"/>
        <circle cx="180" cy="500" r="86" fill="#10b981" opacity="0.86"/>
        <circle cx="330" cy="470" r="112" fill="#6ee7b7" opacity="0.82"/>
        <circle cx="580" cy="520" r="128" fill="#84cc16" opacity="0.74"/>
        <circle cx="775" cy="475" r="92" fill="#c084fc" opacity="0.68"/>
        <path d="M180 668 C300 610 430 610 540 666 C650 720 780 710 900 642" fill="none" stroke="#f8fafc" stroke-width="42" stroke-linecap="round" opacity="0.86"/>
        <rect x="56" y="54" rx="28" width="560" height="150" fill="white" opacity="0.82"/>
        <text x="92" y="112" font-family="Inter, Arial" font-size="34" font-weight="700" fill="#064e3b">${t.header.gardenAI} v${version}</text>
        <text x="92" y="154" font-family="Inter, Arial" font-size="22" fill="#047857">${style}</text>
        <text x="92" y="184" font-family="Inter, Arial" font-size="18" fill="#475569">${colors} · ${note}</text>
      </svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  };

  const createSeasonPlaceholderImage = (season: Season) => {
    const style = selectedConcept?.style || preferences?.style || t.preview.title;
    const meta = t.preview.seasons[season];
    const colors: Record<Season, { sky: string; ground: string; accent: string; foliage: string }> = {
      spring: { sky: '#dcfce7', ground: '#bbf7d0', accent: '#f9a8d4', foliage: '#22c55e' },
      summer: { sky: '#fef3c7', ground: '#86efac', accent: '#f59e0b', foliage: '#15803d' },
      fall: { sky: '#ffedd5', ground: '#fed7aa', accent: '#b45309', foliage: '#65a30d' },
      winter: { sky: '#e0f2fe', ground: '#e2e8f0', accent: '#0f766e', foliage: '#166534' },
    };
    const palette = colors[season];
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="1024" height="768" viewBox="0 0 1024 768">
        <defs>
          <linearGradient id="seasonSky" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stop-color="${palette.sky}"/>
            <stop offset="100%" stop-color="#ffffff"/>
          </linearGradient>
        </defs>
        <rect width="1024" height="768" fill="url(#seasonSky)"/>
        <rect y="500" width="1024" height="268" fill="${palette.ground}"/>
        <path d="M0 560 C170 480 330 586 500 510 C680 432 805 506 1024 455 L1024 768 L0 768 Z" fill="${palette.foliage}" opacity="0.44"/>
        <circle cx="168" cy="510" r="72" fill="${palette.foliage}" opacity="0.82"/>
        <circle cx="340" cy="476" r="104" fill="${palette.accent}" opacity="0.58"/>
        <circle cx="585" cy="522" r="132" fill="${palette.foliage}" opacity="0.68"/>
        <circle cx="804" cy="484" r="92" fill="${palette.accent}" opacity="0.48"/>
        <path d="M140 676 C280 610 440 624 552 674 C678 730 804 708 910 642" fill="none" stroke="#f8fafc" stroke-width="44" stroke-linecap="round" opacity="0.86"/>
        <rect x="56" y="54" rx="28" width="615" height="166" fill="white" opacity="0.84"/>
        <text x="92" y="112" font-family="Inter, Arial" font-size="34" font-weight="700" fill="#064e3b">${meta.label} ${t.preview.title}</text>
        <text x="92" y="154" font-family="Inter, Arial" font-size="22" fill="#047857">${style}</text>
        <text x="92" y="188" font-family="Inter, Arial" font-size="18" fill="#475569">${meta.cue}</text>
      </svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  };

  const buildPreviewRequest = (feedback?: PreviewFeedback | null, season?: Season): GardenPreviewRequest => ({
    user,
    photoPreview,
    location,
    climateData,
    sceneAnalysis,
    preferences,
    selectedConcept,
    identifiedPlants,
    recommendations,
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
    if (previewVersions.length >= MAX_PREVIEW_GENERATIONS) {
      setGenerationError(`Preview generation limit reached (${MAX_PREVIEW_GENERATIONS}). Start a new project to generate more.`);
      return;
    }
    setIsGenerating(true);
    setGenerationError(null);
    setSeasonalPreviewVersions([]);
    const activeFeedback = feedback || previewFeedback;
    const result = await requestGardenPreview(buildPreviewRequest(activeFeedback));
    const prompt = result?.prompt || 'Garden preview request failed before prompt generation.';
    const imageBase64 = result?.imageBase64 || null;
    const sourceType = result?.sourceType || 'placeholder';

    const nextImageUrl = imageBase64
      ? `data:image/png;base64,${imageBase64}`
      : createPlaceholderImage(previewVersions.length + 1, activeFeedback);
    if (sourceType === 'placeholder') {
      setGenerationError(result?.error || 'Image generation is not configured or failed. Showing a placeholder preview.');
    }
    setImageUrl(nextImageUrl);
    addPreviewVersion({
      id: `${Date.now()}`,
      imageUrl: nextImageUrl,
      prompt,
      feedback: activeFeedback || undefined,
      sourceType,
      createdAt: new Date().toISOString(),
    });
    setIsGenerating(false);
  };

  const handleGenerateSeasons = async () => {
    setIsGeneratingSeasons(true);
    const activeFeedback = previewFeedback;
    const generated = await Promise.all(
      seasons.map(async (season) => {
        const result = await requestGardenPreview(buildPreviewRequest(activeFeedback, season));
        const imageUrl = result?.imageBase64
          ? `data:image/png;base64,${result.imageBase64}`
          : createSeasonPlaceholderImage(season);

        return {
          id: `${season}-${Date.now()}`,
          season,
          imageUrl,
          prompt: result?.prompt || `${t.preview.seasons[season].label} placeholder preview`,
          feedback: activeFeedback || undefined,
          createdAt: new Date().toISOString(),
        } satisfies SeasonalPreviewVersion;
      })
    );
    setSeasonalPreviewVersions(generated);
    setSelectedSeason(generated[0]?.season || 'spring');
    setIsGeneratingSeasons(false);
  };

  useEffect(() => { if (!imageUrl && previewVersions.length === 0 && !isGenerating) handleGenerate(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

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

  return (
    <>
      <Header />
      <main className="page-shell animate-fade-in">
        <div className="flow-container">
        <PageIntro eyebrow="Step 6" title={t.preview.title} copy={t.preview.subtitle} />
        <div className="mb-6">
          <BriefChips preferences={preferences} />
        </div>
        {isGenerating && <LoadingSpinner message={t.preview.generating} subMessage={t.preview.generatingSub} />}
        {generationError && (
          <div className="status-error mb-5">
            {generationError}
          </div>
        )}
        {!isGenerating && imageUrl && (
          <div className="space-y-5 animate-reveal">
            <GardenBeforeAfter before={photoPreview} after={imageUrl} beforeLabel={t.preview.uploadedPhoto} afterLabel={t.preview.aiConcept} compact />
            {previewVersions[0]?.sourceType && (
              <p className="rounded-2xl border border-white/10 bg-white/[0.08] px-4 py-3 text-sm font-semibold text-app-muted">
                {previewVersions[0].sourceType === 'image-edit'
                  ? '基于上传原图编辑生成'
                  : previewVersions[0].sourceType === 'text-to-image'
                    ? '概念预览：未完全基于原图'
                    : '占位预览'}
              </p>
            )}
            <SeasonTimeline
              versions={seasonalPreviewVersions}
              selectedSeason={selectedSeason}
              onSeasonChange={setSelectedSeason}
              onGenerate={handleGenerateSeasons}
              isGenerating={isGeneratingSeasons}
            />
            <LayeredGardenMap recommendations={recommendations} concept={selectedConcept} placements={gardenAnalysis?.placements} backgroundImage={photoPreview} />
          </div>
        )}
        {!isGenerating && !imageUrl && (
          <div className="editorial-card p-8 text-center sm:p-12" role="status">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-garden-100">
              <IconGlyph name="image" className="h-8 w-8 text-garden-600" />
            </div>
            <p className="mb-2 font-semibold text-app-text">{t.preview.notAvailable}</p>
            <p className="mb-6 text-sm text-app-muted">{t.preview.notAvailableDesc}</p>
            <button onClick={() => handleGenerate()}
              className="btn-primary">
              {t.common.tryAgain}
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
          <div className="flex gap-2">
            <OneKeyButton variant="secondary" onClick={() => setShowFeedback(true)} disabled={previewVersions.length >= MAX_PREVIEW_GENERATIONS}>
              <IconGlyph name="refresh" />
              {t.preview.regenerate} ({Math.max(0, MAX_PREVIEW_GENERATIONS - previewVersions.length)})
            </OneKeyButton>
          <OneKeyButton onClick={handleContinue} disabled={!imageUrl}>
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
