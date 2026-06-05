'use client';

import Link from 'next/link';
import { useT } from '@/lib/i18n';

export default function AuthErrorPage() {
  const t = useT();
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <div className="w-16 h-16 mx-auto mb-6 bg-red-100 rounded-full flex items-center justify-center">
          <svg className="w-8 h-8 text-red-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">{t.auth.authErrorTitle}</h1>
        <p className="text-gray-500 mb-6">{t.auth.authErrorDesc}</p>
        <Link href="/auth"
          className="inline-flex items-center gap-2 px-6 py-3 bg-garden-600 text-white font-semibold rounded-xl hover:bg-garden-700 transition-colors">
          {t.auth.backToSignIn}
        </Link>
      </div>
    </div>
  );
}
