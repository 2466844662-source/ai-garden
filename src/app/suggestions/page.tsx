'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Header from '@/components/Header';
import PlantCard from '@/components/PlantCard';
import { ActionBar, IconGlyph, PageIntro } from '@/components/EditorialUI';
import { OneKeyButton, OneKeyCard } from '@/components/onekey';
import { BriefChips, LayeredGardenMap, PlantPalette } from '@/components/GardenStudioVisuals';
import { useGardenStore } from '@/store/useGardenStore';
import { createDesignConcepts } from '@/lib/design';
import { generateRecommendations, getClimateZoneLabel } from '@/lib/plants';
import { useT } from '@/lib/i18n';
import type { DesignConcept, GardenAnalysisResponse, PlantRecommendation } from '@/types';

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
    gardenAnalysis,
    setRecommendations,
    setDesignConcepts,
    setSelectedConcept,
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
  const analysisRequestedRef = useRef(false);
  const t = useT();

  useEffect(() => {
    setCurrentStep(6);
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
    setGardenAnalysis(null);
    setPreviewImage(null);
    setPreviewVersions([]);
    setSeasonalPreviewVersions([]);
    setSelectedSeason('spring');
    setPreviewFeedback(null);
  };

  const handleContinue = () => {
    if (!selectedConcept && concepts[0]) setSelectedConcept(concepts[0]);
    router.push('/preview');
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

  return (
    <>
      <Header />
      <main className="page-shell animate-fade-in">
        <div className="flow-container">
        <PageIntro eyebrow="Step 5" title={t.suggestions.title} copy={t.suggestions.subtitle} />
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

        <div className="mb-8 space-y-4">
          {concepts.map((concept, index) => (
            <button key={concept.id} onClick={() => handleSelectConcept(concept)} className="block w-full animate-stagger-up text-left" style={{ animationDelay: `${index * 55}ms` }}>
              <OneKeyCard interactive selected={(selectedConcept?.id || concepts.find((item) => item.selected)?.id) === concept.id} className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-lg font-semibold text-app-text">{conceptText(concept).name}</p>
                    <p className="mt-2 text-sm leading-6 text-app-muted">{conceptText(concept).description}</p>
                  </div>
                  <span className="rounded-full border border-app-primary/20 bg-app-primary/[0.12] px-3 py-1 text-xs font-semibold text-app-primary">
                    {valueLabel(concept.waterUse)}
                  </span>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs font-semibold text-app-muted">{concept.style}</span>
                  <span className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs font-semibold text-app-muted">{valueLabel(concept.maintenance)} {t.values.care}</span>
                  {concept.palette.slice(0, 3).map((color) => (
                    <span key={color} className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs font-semibold text-app-muted">{valueLabel(color)}</span>
                  ))}
                </div>
                <div className="mt-4">
                  <PlantPalette colors={concept.palette} />
                </div>
              </OneKeyCard>
            </button>
          ))}
        </div>

        <div className="mb-8">
          <LayeredGardenMap recommendations={recs} concept={selectedConcept || concepts.find((item) => item.selected)} placements={gardenAnalysis?.placements} backgroundImage={photoPreview} />
          {isAnalyzing && (
            <p className="mt-3 px-1 text-sm font-semibold text-app-muted">AI is refining planting positions...</p>
          )}
        </div>

        {gardenAnalysis && (
          <div className="editorial-card mb-8 p-5">
            <p className="text-sm font-semibold text-app-primary">
              {gardenAnalysis.provider === 'zhipu' ? 'BigModel AI planting plan' : 'Local planting plan'}
            </p>
            <h2 className="mt-1 text-lg font-semibold text-app-text">{gardenAnalysis.designStrategy}</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {gardenAnalysis.plantingSteps.slice(0, 3).map((step) => (
                <div key={step.title} className="rounded-2xl border border-white/10 bg-white/[0.06] p-3">
                  <p className="text-sm font-bold text-app-text">{step.title}</p>
                  <p className="mt-1 text-xs leading-5 text-app-muted">{step.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mb-8 space-y-4">
          {recs.map((rec, index) => (
            <div key={rec.id} className="animate-stagger-up" style={{ animationDelay: `${index * 35}ms` }}>
              <PlantCard plant={rec.plant} type="recommendation" showScore={false} />
            </div>
          ))}
        </div>
        <ActionBar>
          <Link href="/preferences" className="btn-ghost">
            <IconGlyph name="arrow-left" />
            {t.common.back}
          </Link>
          <OneKeyButton onClick={handleContinue} disabled={!selectedConcept && concepts.length === 0}>
            {t.suggestions.continueToPreview}
            <IconGlyph name="arrow-right" />
          </OneKeyButton>
        </ActionBar>
        </div>
      </main>
    </>
  );
}
