'use client';

import { useCallback, useState } from 'react';
import { FileRejection, useDropzone } from 'react-dropzone';
import { IconGlyph } from '@/components/EditorialUI';
import { useT } from '@/lib/i18n';

interface UploadZoneProps {
  onFileSelect: (file: File) => void;
  disabled?: boolean;
}

export default function UploadZone({ onFileSelect, disabled }: UploadZoneProps) {
  const t = useT();
  const [error, setError] = useState('');

  const onDrop = useCallback((acceptedFiles: File[]) => {
    setError('');
    if (acceptedFiles.length > 0) onFileSelect(acceptedFiles[0]);
  }, [onFileSelect]);

  const onDropRejected = useCallback((rejections: FileRejection[]) => {
    const firstError = rejections[0]?.errors[0]?.code;
    if (firstError === 'file-too-large') {
      setError('File is too large. Please upload an image under 10MB.');
      return;
    }
    setError('Unsupported file. Please upload a JPG, PNG, or WEBP image.');
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    onDropRejected,
    accept: { 'image/*': ['.jpeg', '.jpg', '.png', '.webp'] },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024,
    disabled,
  });

  return (
    <div
      {...getRootProps()}
      role="button"
      aria-disabled={disabled}
      aria-label={t.upload.dragInactive}
      className={`editorial-card relative cursor-pointer overflow-hidden border-2 border-dashed p-8 text-center transition-colors duration-200 sm:p-12
        ${isDragActive ? 'border-app-primary bg-app-primary/[0.08]' : 'border-app-border/[0.16] hover:border-app-primary hover:bg-white'}
        ${disabled ? 'cursor-not-allowed opacity-55' : ''}`}
    >
      <input {...getInputProps()} aria-describedby={error ? 'upload-error' : undefined} />
      <div className="relative flex flex-col items-center gap-3">
        <div className={`flex min-h-16 min-w-16 items-center justify-center rounded-full border border-app-border/[0.10] ${isDragActive ? 'bg-app-primary text-app-primary-contrast' : 'bg-app-border/[0.04] text-app-muted'}`}>
          <IconGlyph name="upload" className={`h-8 w-8 ${isDragActive ? 'text-white' : 'text-app-muted'}`} />
        </div>
        {isDragActive ? (
          <p className="font-semibold text-app-primary">{t.upload.dragActive}</p>
        ) : (
          <>
            <p className="font-semibold text-app-text">{t.upload.dragInactive}</p>
            <p className="text-sm text-app-muted">{t.upload.clickToBrowse}</p>
            <p className="mt-1 text-xs font-medium text-app-muted">{t.upload.fileLimit}</p>
          </>
        )}
        {error && (
          <p id="upload-error" className="status-error mt-2" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
