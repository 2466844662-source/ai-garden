'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Header from '@/components/Header';
import PlantCard from '@/components/PlantCard';
import { useGardenStore } from '@/store/useGardenStore';
import { generateRecommendations, getClimateZoneLabel } from '@/lib/plants';
import { useT } from '@/lib/i18n';
import type { PlantRecommendation } from '@/types';

export default function SuggestionsPage() {
  const router = useRouter();
  const { identifiedPlants, climateData, recommendations, setRecommendations, setCurrentStep } = useGardenStore();
  const [recs, setRecs] = useState<PlantRecommendation[]>(recommendations);
  const t = useT();

  useEffect(() => { setCurrentStep(5); if (!climateData) router.push('/location'); }, [climateData, router, setCurrentStep]);
  useEffect(() => {
    if (recs.length > 0) return;
    const selectedPlants = identifiedPlants.filter((p) => p.selected).map((p) => p.id);
    const generated = generateRecommendations(climateData!, selectedPlants);
    setRecs(generated); setRecommendations(generated);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleContinue = () => router.push('/preview');

  if (!climateData) return null;
  const zoneLabel = getClimateZoneLabel(climateData);

  return (
    <>
      <Header />
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8 animate-fade-in">
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">{t.suggestions.title}</h1>
          <p className="mt-2 text-gray-500">{t.suggestions.subtitle}</p>
        </div>
        <div className="bg-gradient-to-r from-garden-500 to-emerald-500 rounded-2xl p-6 text-white mb-8">
          <p className="text-sm opacity-80">{t.suggestions.yourGardenClimate}</p>
          <p className="text-xl font-bold mt-1">{zoneLabel}</p>
          <div className="flex gap-6 mt-3 text-sm opacity-90">
            <span>{Math.round(climateData.avgTemp)}°F {t.suggestions.avg}</span>
            <span>{climateData.humidity}% {t.location.humidity.toLowerCase()}</span>
            <span>{climateData.weather}</span>
          </div>
        </div>
        <div className="space-y-4 mb-8">
          {recs.map((rec) => <PlantCard key={rec.id} plant={rec.plant} type="recommendation" showScore={false} />)}
        </div>
        <div className="flex items-center justify-between mt-8">
          <Link href="/recognition" className="inline-flex items-center gap-2 text-gray-500 hover:text-gray-700 transition-colors">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
            {t.common.back}
          </Link>
          <button onClick={handleContinue}
            className="inline-flex items-center gap-2 px-6 py-3 bg-garden-600 text-white font-semibold rounded-xl hover:bg-garden-700 transition-colors">
            {t.suggestions.continueToPreview}
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
          </button>
        </div>
      </main>
    </>
  );
}
