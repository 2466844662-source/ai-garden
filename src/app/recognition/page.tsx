'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Header from '@/components/Header';
import { ActionBar, IconGlyph, PageIntro } from '@/components/EditorialUI';
import PlantCard from '@/components/PlantCard';
import LoadingSpinner from '@/components/LoadingSpinner';
import { AILensOverlay } from '@/components/GardenStudioVisuals';
import { useGardenStore } from '@/store/useGardenStore';
import { identifyPlant } from '@/lib/plantnet';
import { useT } from '@/lib/i18n';
import type { IdentifiedPlant, SceneAnalysis } from '@/types';

export default function RecognitionPage() {
  const router = useRouter();
  const { photo, photoPreview, sceneAnalysis, identifiedPlants, setIdentifiedPlants, setSceneAnalysis, togglePlantSelection, setCurrentStep } = useGardenStore();
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [plants, setPlants] = useState<IdentifiedPlant[]>(identifiedPlants);
  const t = useT();

  useEffect(() => { setCurrentStep(3); if (!photo) router.push('/upload'); }, [photo, router, setCurrentStep]);

  useEffect(() => {
    if (plants.length > 0) return;
    const runIdentification = async () => {
      setStatus('loading');
      try {
        const file = await fetch(photoPreview || photo!).then((r) => r.blob());
        const imageFile = new File([file], 'garden-photo.jpg', { type: 'image/jpeg' });
        const results = await identifyPlant(imageFile);
        const analysis: SceneAnalysis = {
          spaceType: 'yard',
          lightLevel: results.some((plant) => plant.selected) ? 'full' : 'partial',
          existingFeatures: [t.recognition.plantingBed, t.recognition.outdoorLight, t.recognition.existingGreenery],
          designNotes: t.recognition.sceneDesignNotes,
        };
        setPlants(results); setIdentifiedPlants(results); setSceneAnalysis(analysis); setStatus('success');
      } catch { setStatus('error'); }
    };
    runIdentification();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleToggle = (plantId: string) => {
    setPlants((prev) => prev.map((p) => p.id === plantId ? { ...p, selected: !p.selected } : p));
    togglePlantSelection(plantId);
  };

  const handleContinue = () => { setIdentifiedPlants(plants); router.push('/location'); };
  const selectedCount = plants.filter((p) => p.selected).length;
  const lightLabel = (value: string) => ({ full: t.values.full, partial: t.values.partial, shade: t.values.shade }[value] || value);

  return (
    <>
      <Header />
      <main className="page-shell animate-fade-in">
        <div className="flow-container">
        <PageIntro eyebrow="Step 2" title={t.recognition.title} copy={t.recognition.subtitle} />
        {status === 'loading' && <LoadingSpinner message={t.recognition.identifying} subMessage={t.recognition.identifyingSub} />}
        {status === 'error' && (
          <div className="editorial-card px-6 py-12 text-center" role="alert">
            <p className="font-semibold text-app-danger">{t.recognition.error}</p>
            <button onClick={() => window.location.reload()} className="btn-primary mt-4">{t.common.retry}</button>
          </div>
        )}
        {status === 'success' && (
          <div className="space-y-4">
            <AILensOverlay image={photoPreview || photo} label={t.recognition.aiPlantRecognition} />
            {sceneAnalysis && (
            <div className="editorial-card p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase text-app-primary">{t.recognition.sceneAnalysis}</p>
                    <h2 className="mt-1 text-lg font-bold text-app-text">{sceneAnalysis.spaceType} / {lightLabel(sceneAnalysis.lightLevel)}</h2>
                    <p className="mt-2 text-sm leading-6 text-app-muted">{sceneAnalysis.designNotes}</p>
                  </div>
                  <div className="flex flex-wrap gap-2 sm:max-w-56 sm:justify-end">
                    {sceneAnalysis.existingFeatures.map((feature) => (
                      <span key={feature} className="rounded-full border border-app-border/[0.10] bg-app-border/[0.04] px-3 py-1 text-xs font-bold text-app-muted">{feature}</span>
                    ))}
                  </div>
                </div>
              </div>
            )}
            {plants.map((plant, index) => (
              <div key={plant.id} className="animate-stagger-up" style={{ animationDelay: `${index * 45}ms` }}>
                <PlantCard plant={plant} selected={plant.selected} onToggle={() => handleToggle(plant.id)} />
              </div>
            ))}
          </div>
        )}
        {status === 'success' && (
          <ActionBar>
            <Link href="/upload" className="btn-ghost">
              <IconGlyph name="arrow-left" />
              {t.common.back}
            </Link>
            <div className="flex flex-col items-end gap-2 sm:flex-row sm:items-center sm:gap-4">
              <p className="text-sm font-medium text-app-muted" aria-live="polite">{t.recognition.selected} {selectedCount} {t.recognition.of} {plants.length}</p>
              <button onClick={handleContinue} disabled={selectedCount === 0}
                className="btn-primary">
                {t.common.continue}
                <IconGlyph name="arrow-right" />
              </button>
            </div>
          </ActionBar>
        )}
        </div>
      </main>
    </>
  );
}
