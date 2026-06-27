'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { IconGlyph } from '@/components/EditorialUI';
import { useGardenStore } from '@/store/useGardenStore';
import { createClient } from '@/lib/supabase/client';
import { useT, useLang } from '@/lib/i18n';

const STEPS = [
  { step: 1, labelEn: 'Upload', labelZh: '上传', path: '/upload' },
  { step: 2, labelEn: 'Location', labelZh: '位置', path: '/location' },
  { step: 3, labelEn: 'Preferences', labelZh: '偏好', path: '/preferences' },
  { step: 4, labelEn: 'Plan', labelZh: '方案', path: '/suggestions' },
  { step: 5, labelEn: 'Preview', labelZh: '效果图', path: '/preview' },
  { step: 6, labelEn: 'Summary', labelZh: '总结', path: '/summary' },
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
        <div className="glass-panel relative z-20 flex min-h-16 items-center justify-between gap-3 rounded-[1.25rem] px-3 sm:px-4">
          <Link href="/" className="flex min-h-11 items-center gap-2 rounded-full pr-2 text-app-text text-base font-semibold">
            <Image
              src="/garden-ai-logo.svg"
              alt=""
              width={36}
              height={36}
              aria-hidden="true"
              className="h-9 w-9 rounded-[0.8rem] shadow-[0_10px_28px_rgb(0_0_0_/_0.25)]"
            />
            <span>{t.header.gardenAI}</span>
          </Link>

          <div className="flex items-center gap-1 sm:gap-3">
            {/* Language switcher */}
            <div className="relative">
              <button
                onClick={() => setShowLangMenu(!showLangMenu)}
                aria-label={t.header.switchLanguage}
                aria-expanded={showLangMenu}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-app-muted transition-colors hover:bg-app-border/[0.06] hover:text-app-text"
              >
                <IconGlyph name="globe" className="h-3.5 w-3.5" />
                {lang === 'en' ? 'EN' : '中文'}
              </button>
              {showLangMenu && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setShowLangMenu(false)} />
                  <div className="glass-panel absolute right-0 z-40 mt-2 w-32 !bg-app-surface p-1 animate-fade-in">
                    <button
                      onClick={() => { setLang('en'); setShowLangMenu(false); }}
                      className={`min-h-11 w-full rounded-xl px-3 text-left text-sm transition-colors hover:bg-app-border/[0.06] ${lang === 'en' ? 'text-app-primary font-semibold' : 'text-app-muted'}`}
                    >English</button>
                    <button
                      onClick={() => { setLang('zh'); setShowLangMenu(false); }}
                      className={`min-h-11 w-full rounded-xl px-3 text-left text-sm transition-colors hover:bg-app-border/[0.06] ${lang === 'zh' ? 'text-app-primary font-semibold' : 'text-app-muted'}`}
                    >中文</button>
                  </div>
                </>
              )}
            </div>

            {/* Step indicator */}
            {currentStep > 0 && <div className="hidden lg:flex items-center gap-1">
              {STEPS.map((s) => (
                <div key={s.step} className="flex items-center">
                  {s.step > 1 && (
                    <div className={`h-px w-3 ${s.step <= currentStep ? 'bg-app-primary' : 'bg-app-border/15'}`} />
                  )}
                  <div
                    aria-label={`${t.header.step} ${s.step}: ${lang === 'en' ? s.labelEn : s.labelZh}`}
                    className={`flex min-h-8 items-center justify-center gap-1.5 rounded-full px-2 text-xs font-semibold transition-colors ${
                      s.step === currentStep
                        ? 'bg-app-primary text-app-primary-contrast'
                        : s.step < currentStep
                        ? 'bg-app-primary/10 text-app-primary'
                        : 'bg-app-border/[0.06] text-app-muted'
                    }`}
                  >
                    {s.step < currentStep ? (
                      <IconGlyph name="check" className="h-2.5 w-2.5" />
                    ) : (s.step)}
                    {s.step === currentStep && <span>{lang === 'en' ? s.labelEn : s.labelZh}</span>}
                  </div>
                </div>
              ))}
            </div>}

            <Link href="/projects" className="hidden min-h-11 items-center rounded-full px-3 text-sm font-medium text-app-muted transition-colors hover:bg-app-border/[0.06] hover:text-app-text sm:inline-flex">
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
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-app-primary/10">
                      <span className="text-sm font-semibold text-app-primary">
                        {user.email?.[0]?.toUpperCase() || 'U'}
                      </span>
                    </div>
                  </button>
                  {showUserMenu && (
                    <>
                      <div className="fixed inset-0 z-30" onClick={() => setShowUserMenu(false)} />
                      <div className="glass-panel absolute right-0 z-40 mt-2 w-56 !bg-app-surface p-2 animate-fade-in">
                        <div className="border-b border-app-border/10 px-3 py-3">
                          <p className="truncate text-sm font-semibold text-app-text">{user.email}</p>
                        </div>
                        <button onClick={handleSignOut}
                          className="mt-1 flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-sm font-semibold text-app-muted transition-colors hover:bg-app-border/[0.06] hover:text-app-text">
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
        {currentStep > 0 && <div className="glass-panel relative z-10 mt-2 rounded-[1.25rem] px-4 py-3 lg:hidden">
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
                    step.step <= currentStep ? 'bg-app-primary' : 'bg-app-border/[0.12]'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>}
      </div>
    </header>
  );
}
