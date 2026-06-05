'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Header from '@/components/Header';
import LoadingSpinner from '@/components/LoadingSpinner';
import { useGardenStore } from '@/store/useGardenStore';
import { generateGardenImage, buildGardenPrompt } from '@/lib/stability';
import { useT } from '@/lib/i18n';

export default function PreviewPage() {
  const router = useRouter();
  const { recommendations, previewImage, setPreviewImage, setCurrentStep } = useGardenStore();
  const [isGenerating, setIsGenerating] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(previewImage);
  const t = useT();

  useEffect(() => { setCurrentStep(6); if (recommendations.length === 0) router.push('/suggestions'); }, [recommendations, router, setCurrentStep]);

  const handleGenerate = async () => {
    setIsGenerating(true);
    const prompt = buildGardenPrompt({
      existingPlants: [],
      recommendations: recommendations.slice(0, 5).map((r) => r.plant.commonName),
      colorPalette: ['green', 'purple', 'pink'], location: 'California',
    });
    const result = await generateGardenImage(prompt);
    if (result) { const dataUrl = `data:image/png;base64,${result}`; setImageUrl(dataUrl); setPreviewImage(dataUrl); }
    else { setImageUrl(null); }
    setIsGenerating(false);
  };

  useEffect(() => { if (!imageUrl && !isGenerating) handleGenerate(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleContinue = () => router.push('/summary');

  return (
    <>
      <Header />
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8 animate-fade-in">
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">{t.preview.title}</h1>
          <p className="mt-2 text-gray-500">{t.preview.subtitle}</p>
        </div>
        {isGenerating && <LoadingSpinner message={t.preview.generating} subMessage={t.preview.generatingSub} />}
        {!isGenerating && imageUrl && (
          <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100">
            <img src={imageUrl} alt="Garden preview" className="w-full h-auto" />
          </div>
        )}
        {!isGenerating && !imageUrl && (
          <div className="bg-white rounded-2xl p-12 text-center shadow-sm border border-gray-100">
            <div className="w-16 h-16 mx-auto mb-4 bg-garden-100 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-garden-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="M21 15l-5-5L5 21" /></svg>
            </div>
            <p className="text-gray-600 font-medium mb-2">{t.preview.notAvailable}</p>
            <p className="text-sm text-gray-400 mb-6">{t.preview.notAvailableDesc}</p>
            <button onClick={handleGenerate}
              className="px-6 py-3 bg-garden-600 text-white font-semibold rounded-xl hover:bg-garden-700 transition-colors">
              {t.common.tryAgain}
            </button>
          </div>
        )}
        <div className="flex items-center justify-between mt-8">
          <Link href="/suggestions" className="inline-flex items-center gap-2 text-gray-500 hover:text-gray-700 transition-colors">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
            {t.common.back}
          </Link>
          <button onClick={handleContinue}
            className="inline-flex items-center gap-2 px-6 py-3 bg-garden-600 text-white font-semibold rounded-xl hover:bg-garden-700 transition-colors">
            {t.common.seeSummary}
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
          </button>
        </div>
      </main>
    </>
  );
}
