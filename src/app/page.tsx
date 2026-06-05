'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Header from '@/components/Header';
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
        {/* Hero */}
        <section className="relative overflow-hidden bg-gradient-to-b from-garden-900 via-garden-800 to-garden-950 min-h-[90vh] flex items-center">
          <div className="absolute inset-0 opacity-[0.04]"
               style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23ffffff\' fill-opacity=\'1\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")',
                      backgroundSize: '60px 60px' }} />
          <div className="absolute -right-32 -top-32 w-[500px] h-[500px] opacity-[0.03]">
            <svg viewBox="0 0 200 200" fill="white" xmlns="http://www.w3.org/2000/svg">
              <path d="M100 5C100 5 180 60 180 130C180 170 150 195 100 195C50 195 20 170 20 130C20 60 100 5 100 5Z" />
              <path d="M100 5C100 5 140 65 100 195" stroke="white" strokeWidth="2" fill="none" />
              <path d="M100 30C100 30 70 80 55 120" stroke="white" strokeWidth="1.5" fill="none" opacity="0.6" />
              <path d="M100 30C100 30 130 80 145 120" stroke="white" strokeWidth="1.5" fill="none" opacity="0.6" />
            </svg>
          </div>
          <div className="relative z-10 max-w-5xl mx-auto px-6 sm:px-10 py-24 sm:py-32">
            <div className="max-w-3xl mx-auto text-center">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-white/10 text-white/80 rounded-full text-xs font-medium tracking-widest uppercase mb-8 backdrop-blur-sm border border-white/10">
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 2v10m0 0c-4 0-7 3-7 7h14c0-4-3-7-7-7z" />
                  <path d="M8 12c0-4 4-7 4-7s4 3 4 7" />
                </svg>
                {t.welcome.badge}
              </div>
              <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold text-white leading-[1.1] tracking-tight text-balance mb-6">
                {t.welcome.title}{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-garden-300 via-emerald-200 to-green-300">{t.welcome.titleGreen}</span>
              </h1>
              <p className="text-lg sm:text-xl text-white/60 leading-relaxed text-balance max-w-2xl mx-auto mb-12 font-light">
                {t.welcome.subtitle}
              </p>
              <div className="flex items-center justify-center gap-4">
                <Link
                  href="/upload"
                  onClick={handleStart}
                  className="group inline-flex items-center gap-3 px-10 py-4 bg-white text-garden-900 font-semibold rounded-full text-lg hover:bg-garden-50 transition-all duration-300 shadow-2xl shadow-black/20 hover:shadow-3xl hover:scale-[1.02] active:scale-[0.98]"
                >
                  {t.common.getStarted}
                  <svg className="w-5 h-5 transition-transform duration-300 group-hover:translate-x-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                </Link>
              </div>
            </div>
          </div>
        </section>
        {/* Features */}
        <section className="relative bg-white py-24 sm:py-32">
          <div className="max-w-6xl mx-auto px-6 sm:px-10">
            <div className="text-center mb-16 sm:mb-20">
              <h2 className="text-3xl sm:text-4xl font-bold text-garden-900 mb-4 tracking-tight">How It Works</h2>
              <p className="text-gray-400 max-w-xl mx-auto">Three simple steps to transform your outdoor space</p>
            </div>
            <div className="grid sm:grid-cols-3 gap-8 sm:gap-10">
              {[
                { n: '01', icon: <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></svg>, title: t.welcome.feature1Title, desc: t.welcome.feature1Desc, grad: 'from-garden-50 to-emerald-50', ico: 'text-garden-600' },
                { n: '02', icon: <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="10" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10A15.3 15.3 0 0 1 12 2z" /><path d="M2 12h20" /></svg>, title: t.welcome.feature2Title, desc: t.welcome.feature2Desc, grad: 'from-emerald-50 to-teal-50', ico: 'text-emerald-600' },
                { n: '03', icon: <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="M21 15l-5-5L5 21" /></svg>, title: t.welcome.feature3Title, desc: t.welcome.feature3Desc, grad: 'from-amber-50 to-orange-50', ico: 'text-amber-600' },
              ].map((f) => (
                <div key={f.n} className="group relative bg-white rounded-3xl p-8 sm:p-10 border border-gray-100 hover:border-gray-200 transition-all duration-500 hover:shadow-xl hover:shadow-gray-100/50">
                  <span className="absolute top-6 right-6 text-5xl sm:text-6xl font-bold text-gray-100 select-none transition-colors duration-500 group-hover:text-garden-50">{f.n}</span>
                  <div className={`relative z-10 w-14 h-14 rounded-2xl bg-gradient-to-br ${f.grad} ${f.ico} flex items-center justify-center mb-6 transition-transform duration-500 group-hover:scale-105`}>{f.icon}</div>
                  <h3 className="relative z-10 text-xl font-semibold text-garden-900 mb-3">{f.title}</h3>
                  <p className="relative z-10 text-gray-500 leading-relaxed text-[15px]">{f.desc}</p>
                  <div className="absolute bottom-0 left-8 right-8 h-0.5 bg-gradient-to-r from-transparent via-garden-200 to-transparent scale-x-0 group-hover:scale-x-100 transition-transform duration-500 origin-center" />
                </div>
              ))}
            </div>
          </div>
        </section>
        {/* Footer */}
        <footer className="relative bg-garden-950 py-12 text-center">
          <div className="max-w-4xl mx-auto px-6">
            <div className="flex items-center justify-center gap-3 text-white/30 text-sm mb-4">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M12 2v20M2 12h20" />
                <circle cx="12" cy="12" r="6" />
              </svg>
              <span className="tracking-wider uppercase text-xs">Garden AI</span>
            </div>
            <p className="text-white/20 text-xs tracking-wide">{t.welcome.footer}</p>
          </div>
        </footer>
      </main>
    </>
  );
}
