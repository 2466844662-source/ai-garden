'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Header from '@/components/Header';
import UploadZone from '@/components/UploadZone';
import { useGardenStore } from '@/store/useGardenStore';
import { useT } from '@/lib/i18n';

export default function UploadPage() {
  const router = useRouter();
  const { photo, photoPreview, setPhoto, setPhotoPreview, setCurrentStep } = useGardenStore();
  const [preview, setPreview] = useState<string | null>(photoPreview);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const t = useT();

  useEffect(() => { setCurrentStep(2); }, [setCurrentStep]);

  const handleFileSelect = (file: File) => {
    setSelectedFile(file);
    setPhoto(URL.createObjectURL(file));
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
  };

  return (
    <>
      <Header />
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8 animate-fade-in">
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">{t.upload.title}</h1>
          <p className="mt-2 text-gray-500">{t.upload.subtitle}</p>
        </div>
        {!preview ? (
          <UploadZone onFileSelect={handleFileSelect} />
        ) : (
          <div className="space-y-4">
            <div className="relative rounded-2xl overflow-hidden border border-gray-200 bg-white">
              <img src={preview} alt="Garden preview" className="w-full h-64 sm:h-80 object-cover" />
              <button onClick={handleRemove}
                className="absolute top-3 right-3 p-2 bg-white/90 backdrop-blur-sm rounded-full shadow-sm hover:bg-white transition-colors">
                <svg className="w-5 h-5 text-gray-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg>
              </button>
            </div>
            <p className="text-sm text-gray-500 text-center">{t.upload.photoReady}</p>
          </div>
        )}
        <div className="flex items-center justify-between mt-8">
          <Link href="/" className="inline-flex items-center gap-2 text-gray-500 hover:text-gray-700 transition-colors">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
            {t.common.back}
          </Link>
          <button onClick={handleContinue} disabled={!preview}
            className="inline-flex items-center gap-2 px-6 py-3 bg-garden-600 text-white font-semibold rounded-xl hover:bg-garden-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed">
            {t.common.continue}
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
          </button>
        </div>
      </main>
    </>
  );
}
