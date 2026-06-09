'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Header from '@/components/Header';
import { IconGlyph } from '@/components/EditorialUI';
import { GardenBeforeAfter, PlantPalette } from '@/components/GardenStudioVisuals';
import { useGardenStore } from '@/store/useGardenStore';
import { createClient } from '@/lib/supabase/client';
import { useT } from '@/lib/i18n';

export default function HomePage() {
  const router = useRouter();
  const reset = useGardenStore((s) => s.reset);
  const setCurrentStep = useGardenStore((s) => s.setCurrentStep);
  const user = useGardenStore((s) => s.user);
  const t = useT();

  /*
   * Auth principle (offline-first):
   *
   * The app supports two modes determined by Supabase env vars:
   *
   * 1. OFFLINE MODE (default) — Supabase .env vars are placeholder values:
   *    - createClient() returns null
   *    - middleware.ts skips all auth checks
   *    - "Get Started" proceeds directly — no sign-in required
   *    - All features function normally using mock data
   *      (e.g. plant identification, climate data)
   *
   * 2. ONLINE MODE — real Supabase credentials are configured:
   *    - Protected routes are guarded by middleware.ts
   *    - "Get Started" checks auth client-side here:
   *      if user is not logged in, redirect to /auth
   *    - After login, user is redirected back to /upload
   *
   * handleStart implements the client-side check.
   * middleware.ts provides the server-side safeguard.
   */

  const handleStart = () => {
    reset();
    const supabase = createClient();
    if (!supabase) return; // Offline mode — proceed without auth
    if (!user) {
      router.push('/auth?redirect=/upload');
    }
  };

  useEffect(() => { setCurrentStep(1); }, [setCurrentStep]);

  return (
    <>
      <Header />
      <main className="animate-fade-in">
        <section className="relative overflow-hidden px-4 pb-5 pt-6 sm:px-6 lg:px-8">
          <div className="page-container relative min-h-[calc(100dvh-7rem)] overflow-hidden rounded-[2.5rem] border border-white/10 bg-[linear-gradient(145deg,rgb(7_16_28),rgb(16_32_42)_48%,rgb(3_9_16))] px-5 pb-7 pt-16 shadow-[0_32px_110px_rgb(0_0_0_/_0.45)] sm:px-10 sm:pt-20 lg:grid lg:grid-cols-[0.86fr_1.14fr] lg:items-center lg:gap-10 lg:px-12 lg:pt-22">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/60 to-transparent" />
            <div className="relative z-10 mx-auto max-w-2xl text-center lg:mx-0 lg:text-left">
              <p className="section-eyebrow">AI garden design studio</p>
              <h1 className="mt-4 text-balance text-5xl font-semibold leading-[1.02] text-app-text sm:text-6xl lg:text-7xl">
                {t.welcome.title} <span className="text-app-primary">{t.welcome.titleGreen}</span>
              </h1>
              <p className="mt-5 text-lg leading-8 text-app-muted sm:text-xl">
                {t.welcome.subtitle}
              </p>
              <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row lg:items-start">
                <Link href="/upload" onClick={handleStart} className="btn-primary px-7 py-3 text-base">
                  {t.common.getStarted}
                  <IconGlyph name="arrow-right" />
                </Link>
                <Link href="/projects" className="btn-secondary px-7 py-3 text-base">
                  {t.welcome.myDesigns}
                </Link>
              </div>
              <div className="mt-8 flex flex-wrap justify-center gap-2 text-xs font-semibold text-app-muted lg:justify-start">
                {[t.welcome.feature1Title, t.welcome.feature2Title, t.welcome.feature3Title].map((item) => (
                  <span key={item} className="rounded-full border border-white/10 bg-white/[0.08] px-3 py-2 backdrop-blur-xl">
                    {item}
                  </span>
                ))}
              </div>
            </div>
            <div className="relative z-10 mx-auto mt-10 max-w-4xl lg:mt-0">
              <div className="liquid-glass rounded-[2.25rem] p-2">
                <GardenBeforeAfter
                  before="/images/home-garden-before.png"
                  after="/images/home-garden-after.png"
                  beforeLabel="Before"
                  afterLabel="AI plan"
                  compact
                />
              </div>
              <div className="liquid-glass mx-auto mt-4 flex max-w-3xl flex-col items-center justify-between gap-3 rounded-full px-5 py-3 text-sm text-app-muted sm:flex-row">
                <span className="font-semibold text-app-text">{t.welcome.generatedPlan}</span>
                <PlantPalette colors={['green', 'purple', 'white', 'yellow']} />
              </div>
            </div>
          </div>
        </section>
        <section className="px-4 py-5 sm:px-6 lg:px-8">
          <div className="page-container liquid-glass rounded-[2.25rem] px-5 py-12 sm:px-10 sm:py-16">
            <div className="mx-auto mb-10 max-w-3xl text-center">
              <p className="section-eyebrow">{t.welcome.workflow}</p>
              <h2 className="section-title mt-2">{t.welcome.howItWorks}</h2>
              <p className="section-copy mx-auto">{t.welcome.workflowDesc}</p>
            </div>
            <div className="grid gap-8 sm:grid-cols-3">
              {[
                { n: '01', icon: <IconGlyph name="upload" className="h-6 w-6" />, title: t.welcome.feature1Title, desc: t.welcome.feature1Desc },
                { n: '02', icon: <IconGlyph name="globe" className="h-6 w-6" />, title: t.welcome.feature2Title, desc: t.welcome.feature2Desc },
                { n: '03', icon: <IconGlyph name="image" className="h-6 w-6" />, title: t.welcome.feature3Title, desc: t.welcome.feature3Desc },
              ].map((f) => (
                <div key={f.n} className="rounded-[1.5rem] border border-white/10 bg-white/[0.06] p-6 text-center backdrop-blur-xl">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-app-primary/[0.15] text-app-primary">{f.icon}</div>
                  <h3 className="mt-5 text-xl font-semibold text-app-text">{f.title}</h3>
                  <p className="mt-3 text-base leading-7 text-app-muted">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
        {/* Footer */}
        <footer className="relative border-t border-white/10 py-12 text-center">
          <div className="mx-auto max-w-4xl px-6">
            <div className="mb-4 flex items-center justify-center gap-3 text-sm text-app-muted">
              <IconGlyph name="leaf" />
              <span className="text-xs font-semibold uppercase">{t.header.gardenAI}</span>
            </div>
            <p className="text-xs text-app-muted">{t.welcome.footer}</p>
          </div>
        </footer>
      </main>
    </>
  );
}
