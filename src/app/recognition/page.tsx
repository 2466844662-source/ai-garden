'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Header from '@/components/Header';
import PlantCard from '@/components/PlantCard';
import LoadingSpinner from '@/components/LoadingSpinner';
import { useGardenStore } from '@/store/useGardenStore';
import { identifyPlant } from '@/lib/plantnet';
import { useT } from '@/lib/i18n';
import type { IdentifiedPlant } from '@/types';

export default function RecognitionPage() {
  const router = useRouter();
  const { photo, photoPreview, identifiedPlants, setIdentifiedPlants, togglePlantSelection, setCurrentStep } = useGardenStore();
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [plants, setPlants] = useState<IdentifiedPlant[]>(identifiedPlants);
  const t = useT();

  useEffect(() => { setCurrentStep(4); if (!photo) router.push('/upload'); }, [photo, router, setCurrentStep]);

  useEffect(() => {
    if (plants.length > 0) return;
    const runIdentification = async () => {
      setStatus('loading');
      try {
        const file = await fetch(photoPreview || photo!).then((r) => r.blob());
        const imageFile = new File([file], 'garden-photo.jpg', { type: 'image/jpeg' });
        const results = await identifyPlant(imageFile);
        setPlants(results); setIdentifiedPlants(results); setStatus('success');
      } catch { setStatus('error'); }
    };
    runIdentification();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleToggle = (plantId: string) => {
    setPlants((prev) => prev.map((p) => p.id === plantId ? { ...p, selected: !p.selected } : p));
    togglePlantSelection(plantId);
  };

  const handleContinue = () => { setIdentifiedPlants(plants); router.push('/suggestions'); };
  const selectedCount = plants.filter((p) => p.selected).length;

  return (
    <>
      <Header />
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8 animate-fade-in">
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">{t.recognition.title}</h1>
          <p className="mt-2 text-gray-500">{t.recognition.subtitle}</p>
        </div>
        {status === 'loading' && <LoadingSpinner message={t.recognition.identifying} subMessage={t.recognition.identifyingSub} />}
        {status === 'error' && (
          <div className="text-center py-12">
            <p className="text-red-500 font-medium">{t.recognition.error}</p>
            <button onClick={() => window.location.reload()} className="mt-4 px-6 py-3 bg-garden-600 text-white font-semibold rounded-xl">{t.common.retry}</button>
          </div>
        )}
        {status === 'success' && (
          <div className="space-y-4">
            {plants.map((plant) => (
              <PlantCard key={plant.id} plant={plant} selected={plant.selected} onToggle={() => handleToggle(plant.id)} />
            ))}
          </div>
        )}
        {status === 'success' && (
          <div className="flex items-center justify-between mt-8">
            <Link href="/location" className="inline-flex items-center gap-2 text-gray-500 hover:text-gray-700 transition-colors">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
              {t.common.back}
            </Link>
            <div className="flex items-center gap-4">
              <p className="text-sm text-gray-500">{t.recognition.selected} {selectedCount} {t.recognition.of} {plants.length}</p>
              <button onClick={handleContinue} disabled={selectedCount === 0}
                className="inline-flex items-center gap-2 px-6 py-3 bg-garden-600 text-white font-semibold rounded-xl hover:bg-garden-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed">
                {t.common.continue}
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
              </button>
            </div>
          </div>
        )}
      </main>
    </>
  );
}
