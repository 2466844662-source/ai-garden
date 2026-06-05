'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Header from '@/components/Header';
import { useGardenStore } from '@/store/useGardenStore';
import { getClimateZoneLabel } from '@/lib/plants';
import { useT } from '@/lib/i18n';

export default function SummaryPage() {
  const router = useRouter();
  const { identifiedPlants, climateData, recommendations, previewImage, setCurrentStep, reset } = useGardenStore();
  const t = useT();

  useEffect(() => { setCurrentStep(7); if (!climateData || identifiedPlants.length === 0) router.push('/'); }, [climateData, identifiedPlants, router, setCurrentStep]);
  const handleStartOver = () => { reset(); router.push('/'); };

  if (!climateData || identifiedPlants.length === 0) return null;
  const selectedPlants = identifiedPlants.filter((p) => p.selected);
  const zoneLabel = getClimateZoneLabel(climateData);

  return (
    <>
      <Header />
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8 animate-fade-in">
        <div className="text-center mb-10">
          <div className="w-16 h-16 mx-auto mb-4 bg-garden-100 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-garden-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">{t.summary.title}</h1>
          <p className="mt-2 text-gray-500">{t.summary.subtitle}</p>
        </div>

        <div className="bg-gradient-to-r from-garden-500 to-emerald-500 rounded-2xl p-6 text-white mb-6">
          <h2 className="text-sm opacity-80 font-medium uppercase tracking-wider">{t.summary.climateLocation}</h2>
          <p className="text-xl font-bold mt-2">{zoneLabel}</p>
          <div className="flex gap-6 mt-3 text-sm opacity-90">
            <span>{Math.round(climateData.avgTemp)}°F avg</span>
            <span>{climateData.humidity}% humidity</span>
            <span>{climateData.weather}</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">{t.summary.identifiedPlants}</h2>
            <span className="text-sm text-garden-600 font-medium">{selectedPlants.length} selected</span>
          </div>
          <div className="space-y-3">
            {selectedPlants.map((plant) => (
              <div key={plant.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-garden-100 to-emerald-100 flex items-center justify-center flex-shrink-0">
                  <svg className="w-5 h-5 text-garden-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 2v10m0 0c-4 0-7 3-7 7h14c0-4-3-7-7-7z" /><path d="M8 12c0-4 4-7 4-7s4 3 4 7" /></svg>
                </div>
                <div className="flex-1">
                  <p className="font-medium text-gray-900">{plant.commonName}</p>
                  <p className="text-xs text-gray-400 italic">{plant.scientificName}</p>
                </div>
                <span className="text-xs font-semibold text-garden-600 bg-garden-50 px-2 py-1 rounded-full">{Math.round(plant.score * 100)}%</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">{t.summary.recommendedPlants}</h2>
            <span className="text-sm text-garden-600 font-medium">{recommendations.length} {t.summary.suggestions}</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {recommendations.slice(0, 8).map((rec) => (
              <div key={rec.id} className="p-3 bg-gray-50 rounded-xl text-center">
                <p className="font-medium text-sm text-gray-900 truncate">{rec.plant.commonName}</p>
                {rec.plant.chineseName && <p className="text-xs text-gray-400">{rec.plant.chineseName}</p>}
                <p className="text-xs text-garden-600 mt-1">{rec.plant.waterNeeds} water · {rec.plant.sunNeeds} sun</p>
              </div>
            ))}
          </div>
        </div>

        {previewImage && (
          <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 mb-6">
            <div className="p-4 border-b border-gray-50"><h2 className="font-semibold text-gray-900">{t.summary.designPreview}</h2></div>
            <img src={previewImage} alt="Garden design preview" className="w-full h-auto" />
          </div>
        )}

        <div className="text-center mt-8 mb-16">
          <button onClick={handleStartOver}
            className="inline-flex items-center gap-2 px-8 py-4 bg-garden-600 text-white font-semibold rounded-xl hover:bg-garden-700 transition-colors shadow-lg shadow-garden-200">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /></svg>
            {t.common.startOver}
          </button>
          <p className="text-xs text-gray-400 mt-3">{t.summary.startFresh}</p>
        </div>
      </main>
    </>
  );
}
