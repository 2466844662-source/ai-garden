'use client';

import { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { useT } from '@/lib/i18n';

interface UploadZoneProps {
  onFileSelect: (file: File) => void;
  disabled?: boolean;
}

export default function UploadZone({ onFileSelect, disabled }: UploadZoneProps) {
  const t = useT();

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) onFileSelect(acceptedFiles[0]);
  }, [onFileSelect]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': ['.jpeg', '.jpg', '.png', '.webp'] },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024,
    disabled,
  });

  return (
    <div
      {...getRootProps()}
      className={`relative border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all duration-200
        ${isDragActive ? 'border-garden-500 bg-garden-50 scale-[1.02]' : 'border-gray-300 hover:border-garden-400 hover:bg-gray-50'}
        ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
    >
      <input {...getInputProps()} />
      <div className="flex flex-col items-center gap-3">
        <div className={`p-4 rounded-full ${isDragActive ? 'bg-garden-100' : 'bg-gray-100'}`}>
          <svg className={`w-8 h-8 ${isDragActive ? 'text-garden-600' : 'text-gray-400'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
        </div>
        {isDragActive ? (
          <p className="text-garden-600 font-medium">{t.upload.dragActive}</p>
        ) : (
          <>
            <p className="text-gray-700 font-medium">{t.upload.dragInactive}</p>
            <p className="text-gray-400 text-sm">{t.upload.clickToBrowse}</p>
            <p className="text-gray-400 text-xs mt-1">{t.upload.fileLimit}</p>
          </>
        )}
      </div>
    </div>
  );
}
