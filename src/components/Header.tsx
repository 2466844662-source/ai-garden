'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { IconGlyph } from '@/components/EditorialUI';
import { useGardenStore } from '@/store/useGardenStore';
import { createClient } from '@/lib/supabase/client';
import { useT, useLang } from '@/lib/i18n';

const STEPS = [
  { step: 1, labelEn: 'Welcome', labelZh: '欢迎', path: '/' },
  { step: 2, labelEn: 'Upload', labelZh: '上传', path: '/upload' },
  { step: 3, labelEn: 'Identify', labelZh: '识别', path: '/recognition' },
  { step: 4, labelEn: 'Location', labelZh: '位置', path: '/location' },
  { step: 5, labelEn: 'Preferences', labelZh: '问答', path: '/preferences' },
  { step: 6, labelEn: 'Suggestions', labelZh: '建议', path: '/suggestions' },
  { step: 7, labelEn: 'Preview', labelZh: '预览', path: '/preview' },
  { step: 8, labelEn: 'Summary', labelZh: '总结', path: '/summary' },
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
    <header className="sticky top-0 z-50 bg-transparent px-3 pt-3 sm:px-5">
      <div className="page-container px-4 sm:px-6 lg:px-8" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="glass-panel flex min-h-16 items-center justify-between gap-3 rounded-full px-3 sm:px-4">
          <Link href="/" className="flex min-h-11 items-center gap-2 rounded-full pr-2 text-app-text text-base font-semibold">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-app-primary">
              <IconGlyph name="leaf" className="h-5 w-5" />
            </span>
            <span>{t.header.gardenAI}</span>
          </Link>

          <div className="flex items-center gap-1 sm:gap-3">
            {/* Language switcher */}
            <div className="relative">
              <button
                onClick={() => setShowLangMenu(!showLangMenu)}
                aria-label={t.header.switchLanguage}
                aria-expanded={showLangMenu}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-app-muted transition-colors hover:bg-white/10 hover:text-app-text"
              >
                <IconGlyph name="globe" className="h-3.5 w-3.5" />
                {lang === 'en' ? 'EN' : '中文'}
              </button>
              {showLangMenu && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setShowLangMenu(false)} />
                  <div className="glass-panel absolute right-0 z-20 mt-2 w-32 p-1 animate-fade-in">
                    <button
                      onClick={() => { setLang('en'); setShowLangMenu(false); }}
                      className={`min-h-11 w-full rounded-xl px-3 text-left text-sm transition-colors hover:bg-white/10 ${lang === 'en' ? 'text-app-primary font-semibold' : 'text-app-muted'}`}
                    >English</button>
                    <button
                      onClick={() => { setLang('zh'); setShowLangMenu(false); }}
                      className={`min-h-11 w-full rounded-xl px-3 text-left text-sm transition-colors hover:bg-white/10 ${lang === 'zh' ? 'text-app-primary font-semibold' : 'text-app-muted'}`}
                    >中文</button>
                  </div>
                </>
              )}
            </div>

            {/* Step indicator */}
            <div className="hidden lg:flex items-center gap-0.5">
              {STEPS.slice(1).map((s) => (
                <div key={s.step} className="flex items-center">
                  {s.step > 2 && (
                    <div className={`w-4 h-px ${s.step <= currentStep ? 'bg-app-primary' : 'bg-app-border/20'}`} />
                  )}
                  <div
                    aria-label={`${t.header.step} ${s.step}`}
                    className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold transition-colors ${
                      s.step === currentStep
                        ? 'bg-app-primary text-app-primary-contrast'
                        : s.step < currentStep
                        ? 'bg-app-primary/20 text-app-primary'
                        : 'bg-white/10 text-app-muted'
                    }`}
                  >
                    {s.step < currentStep ? (
                      <IconGlyph name="check" className="h-2.5 w-2.5" />
                    ) : (s.step)}
                  </div>
                </div>
              ))}
            </div>

            <Link href="/projects" className="hidden min-h-11 items-center rounded-full px-3 text-sm font-medium text-app-muted transition-colors hover:bg-white/10 hover:text-app-text sm:inline-flex">
              {t.header.projects}
            </Link>

            {/* User menu */}
            <div className="relative">
              {user ? (
                <>
                  <button onClick={() => setShowUserMenu(!showUserMenu)}
                    aria-label={t.header.openUserMenu}
                    aria-expanded={showUserMenu}
                    className="icon-button">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-app-primary/20">
                      <span className="text-sm font-semibold text-app-primary">
                        {user.email?.[0]?.toUpperCase() || 'U'}
                      </span>
                    </div>
                  </button>
                  {showUserMenu && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setShowUserMenu(false)} />
                      <div className="glass-panel absolute right-0 z-20 mt-2 w-56 p-2 animate-fade-in">
                        <div className="border-b border-app-border/10 px-3 py-3">
                          <p className="truncate text-sm font-semibold text-app-text">{user.email}</p>
                        </div>
                        <button onClick={handleSignOut}
                          className="mt-1 flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-sm font-semibold text-app-muted transition-colors hover:bg-white/10 hover:text-app-text">
                          <IconGlyph name="logout" className="h-3.5 w-3.5" />
                          {t.common.signOut}
                        </button>
                      </div>
                    </>
                  )}
                </>
              ) : (
                <Link href="/auth"
                  className="btn-primary min-h-11 px-4 py-2 text-sm">
                  {t.common.signIn}
                </Link>
              )}
            </div>
          </div>
        </div>
        <div className="glass-panel mt-2 rounded-[1.25rem] px-4 py-3 lg:hidden">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase text-app-primary">{t.header.step} {currentStep} / {STEPS.length}</p>
              <p className="truncate text-sm font-semibold text-app-text">
                {STEPS.find((step) => step.step === currentStep)?.[lang === 'en' ? 'labelEn' : 'labelZh']}
              </p>
            </div>
            <div className="flex flex-1 items-center gap-1" aria-hidden="true">
              {STEPS.map((step) => (
                <span
                  key={step.step}
                  className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                    step.step <= currentStep ? 'bg-app-primary' : 'bg-app-border/[0.15]'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
