'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import Header from '@/components/Header';
import { ActionBar, IconGlyph, PageIntro } from '@/components/EditorialUI';
import UploadZone from '@/components/UploadZone';
import { AILensOverlay } from '@/components/GardenStudioVisuals';
import { useGardenStore } from '@/store/useGardenStore';
import { useLang, useT } from '@/lib/i18n';

export default function UploadPage() {
  const router = useRouter();
  const {
    photoPreview,
    setPhoto,
    setPhotoPreview,
    setSceneAnalysis,
    setIdentifiedPlants,
    setLocation,
    setClimateData,
    setPreferences,
    setRecommendations,
    setDesignConcepts,
    setSelectedConcept,
    setPreviewImage,
    setPreviewVersions,
    setSeasonalPreviewVersions,
    setSelectedSeason,
    setPreviewFeedback,
    setGardenAnalysis,
    setCurrentStep,
  } = useGardenStore();
  const [preview, setPreview] = useState<string | null>(photoPreview);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const t = useT();
  const [lang] = useLang();

  useEffect(() => { setCurrentStep(1); }, [setCurrentStep]);

  const handleFileSelect = (file: File) => {
    setSelectedFile(file);
    setPhoto(URL.createObjectURL(file));
    setSceneAnalysis(null);
    setIdentifiedPlants([]);
    setLocation(null);
    setClimateData(null);
    setPreferences(null);
    setRecommendations([]);
    setDesignConcepts([]);
    setSelectedConcept(null);
    setPreviewImage(null);
    setPreviewVersions([]);
    setSeasonalPreviewVersions([]);
    setSelectedSeason('spring');
    setPreviewFeedback(null);
    setGardenAnalysis(null);
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      setPreview(result);
      setPhotoPreview(result);
    };
    reader.readAsDataURL(file);
  };

  const handleContinue = () => router.push('/location');

  const handleRemove = () => {
    setSelectedFile(null);
    setPreview(null);
    setPhoto(null);
    setPhotoPreview(null);
    setSceneAnalysis(null);
    setIdentifiedPlants([]);
    setLocation(null);
    setClimateData(null);
    setPreferences(null);
    setRecommendations([]);
    setDesignConcepts([]);
    setSelectedConcept(null);
    setPreviewImage(null);
    setPreviewVersions([]);
    setSeasonalPreviewVersions([]);
    setSelectedSeason('spring');
    setPreviewFeedback(null);
    setGardenAnalysis(null);
  };

  return (
    <>
      <Header />
      <main className="page-shell animate-fade-in">
        <div className="flow-container">
        <PageIntro eyebrow={lang === 'zh' ? '第 1 步' : 'Step 1'} title={t.upload.title} copy={t.upload.subtitle} />
        {!preview ? (
          <UploadZone onFileSelect={handleFileSelect} />
        ) : (
          <div className="space-y-4">
            <div className="glass-panel relative overflow-hidden p-2 animate-reveal">
              <Image src={preview} alt="Garden preview" width={720} height={520} unoptimized className="h-72 w-full rounded-2xl object-cover sm:h-96" />
              <button onClick={handleRemove}
                aria-label="Remove selected photo"
                className="icon-button absolute right-5 top-5 bg-app-glass/90 shadow-glass-sm backdrop-blur-md">
                <IconGlyph name="close" />
              </button>
            </div>
            <AILensOverlay image={preview} label={t.upload.aiPreview} />
            <p className="status-success text-center" role="status">{t.upload.photoReady}</p>
          </div>
        )}
        <ActionBar>
          <Link href="/" className="btn-ghost">
            <IconGlyph name="arrow-left" />
            {t.common.back}
          </Link>
          <div className="text-right">
            {!preview && <p className="mb-2 text-xs font-semibold text-app-muted">{lang === 'zh' ? '上传一张照片后才能继续' : 'Upload one photo to continue'}</p>}
            <button onClick={handleContinue} disabled={!preview} className="btn-primary">
              {t.common.continue}
              <IconGlyph name="arrow-right" />
            </button>
          </div>
        </ActionBar>
        </div>
      </main>
    </>
  );
}
