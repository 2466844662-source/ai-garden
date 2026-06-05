'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useGardenStore } from '@/store/useGardenStore';
import { createClient } from '@/lib/supabase/client';
import { useT, useLang } from '@/lib/i18n';

const STEPS = [
  { step: 1, labelEn: 'Welcome', labelZh: '欢迎', path: '/' },
  { step: 2, labelEn: 'Upload', labelZh: '上传', path: '/upload' },
  { step: 3, labelEn: 'Location', labelZh: '位置', path: '/location' },
  { step: 4, labelEn: 'Identify', labelZh: '识别', path: '/recognition' },
  { step: 5, labelEn: 'Suggestions', labelZh: '建议', path: '/suggestions' },
  { step: 6, labelEn: 'Preview', labelZh: '预览', path: '/preview' },
  { step: 7, labelEn: 'Summary', labelZh: '总结', path: '/summary' },
];

export default function Header() {
  const router = useRouter();
  const currentStep = useGardenStore((s) => s.currentStep);
  const user = useGardenStore((s) => s.user);
  const setUser = useGardenStore((s) => s.setUser);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showLangMenu, setShowLangMenu] = useState(false);
  const t = useT();
  const [lang, setLang] = useLang();

  useEffect(() => {
    const checkUser = async () => {
      const supabase = createClient();
      if (!supabase) return;
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setUser({ id: session.user.id, email: session.user.email });
      }
    };
    if (!user) checkUser();
  }, [user, setUser]);

  const handleSignOut = async () => {
    const supabase = createClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
    setShowUserMenu(false);
    router.push('/auth');
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-50 bg-white/70 backdrop-blur-xl border-b border-gray-100/80">
      <div className="max-w-6xl mx-auto px-6 sm:px-10">
        <div className="flex items-center justify-between h-14 sm:h-16">
          <Link href="/" className="flex items-center gap-2.5 text-garden-800 font-semibold text-base sm:text-lg tracking-tight">
            <svg className="w-6 h-6 sm:w-7 sm:h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M12 2v20M2 12h20" />
              <circle cx="12" cy="12" r="6" />
            </svg>
            {t.header.gardenAI}
          </Link>

          <div className="flex items-center gap-1 sm:gap-3">
            {/* Language switcher */}
            <div className="relative">
              <button
                onClick={() => setShowLangMenu(!showLangMenu)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-gray-400 hover:text-gray-600 hover:bg-gray-100/50 transition-colors"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10A15.3 15.3 0 0 1 12 2z" />
                </svg>
                {lang === 'en' ? 'EN' : '中文'}
              </button>
              {showLangMenu && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setShowLangMenu(false)} />
                  <div className="absolute right-0 mt-1.5 w-24 bg-white/90 backdrop-blur-xl rounded-xl shadow-lg border border-gray-100/80 z-20 py-1 animate-fade-in">
                    <button
                      onClick={() => { setLang('en'); setShowLangMenu(false); }}
                      className={`w-full px-3 py-2 text-sm text-left hover:bg-gray-50 transition-colors ${lang === 'en' ? 'text-garden-600 font-medium' : 'text-gray-500'}`}
                    >English</button>
                    <button
                      onClick={() => { setLang('zh'); setShowLangMenu(false); }}
                      className={`w-full px-3 py-2 text-sm text-left hover:bg-gray-50 transition-colors ${lang === 'zh' ? 'text-garden-600 font-medium' : 'text-gray-500'}`}
                    >中文</button>
                  </div>
                </>
              )}
            </div>

            {/* Step indicator */}
            <div className="hidden sm:flex items-center gap-0.5">
              {STEPS.slice(1).map((s) => (
                <div key={s.step} className="flex items-center">
                  {s.step > 2 && (
                    <div className={`w-4 h-px ${s.step <= currentStep ? 'bg-garden-400' : 'bg-gray-200'}`} />
                  )}
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-medium transition-colors ${
                      s.step === currentStep
                        ? 'bg-garden-500 text-white'
                        : s.step < currentStep
                        ? 'bg-garden-100 text-garden-500'
                        : 'bg-gray-100 text-gray-300'
                    }`}
                  >
                    {s.step < currentStep ? (
                      <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                        <path d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (s.step)}
                  </div>
                </div>
              ))}
            </div>

            {/* User menu */}
            <div className="relative ml-2">
              {user ? (
                <>
                  <button onClick={() => setShowUserMenu(!showUserMenu)}
                    className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-gray-100/50 transition-colors">
                    <div className="w-7 h-7 rounded-full bg-garden-100 flex items-center justify-center">
                      <span className="text-garden-700 font-semibold text-xs">
                        {user.email?.[0]?.toUpperCase() || 'U'}
                      </span>
                    </div>
                  </button>
                  {showUserMenu && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setShowUserMenu(false)} />
                      <div className="absolute right-0 mt-1.5 w-48 bg-white/90 backdrop-blur-xl rounded-xl shadow-lg border border-gray-100/80 z-20 py-1.5 animate-fade-in">
                        <div className="px-3.5 py-2 border-b border-gray-50">
                          <p className="text-xs font-medium text-gray-900 truncate">{user.email}</p>
                        </div>
                        <button onClick={handleSignOut}
                          className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-gray-500 hover:bg-gray-50 transition-colors">
                          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                            <polyline points="16 17 21 12 16 7" />
                            <line x1="21" y1="12" x2="9" y2="12" />
                          </svg>
                          {t.common.signOut}
                        </button>
                      </div>
                    </>
                  )}
                </>
              ) : (
                <Link href="/auth"
                  className="inline-flex items-center gap-2 px-4 py-1.5 bg-garden-600 text-white text-xs font-medium rounded-full hover:bg-garden-700 transition-all duration-300">
                  {t.common.signIn}
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
