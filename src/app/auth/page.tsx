'use client';

import { Suspense, useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { useT } from '@/lib/i18n';

type AuthMode = 'login' | 'phone' | 'signup';

function AuthForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '/';
  const t = useT();

  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  useEffect(() => {
    const checkSession = async () => {
      const supabase = createClient();
      if (!supabase) return;
      const { data: { session } } = await supabase.auth.getSession();
      if (session) router.push(redirectTo);
    };
    checkSession();
  }, [router, redirectTo]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const supabase = createClient();
      if (!supabase) {
        // Offline mode — just simulate login
        setMessage({ type: 'success', text: mode === 'signup' ? t.auth.checkEmail : t.common.success });
        setLoading(false);
        return;
      }
      if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({
          email, password,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
        });
        if (error) throw new Error(error.message);
        setMessage({ type: 'success', text: t.auth.checkEmail });
      } else if (mode === 'phone') {
        // Phone auth would need an SMS provider configured
        setMessage({ type: 'error', text: 'Phone login requires SMS provider configuration.' });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw new Error(error.message);
        router.push(redirectTo);
        router.refresh();
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || t.auth.authError });
    } finally {
      setLoading(false);
    }
  };

  const handleSendCode = () => {
    setMessage(null);
    if (!phone || phone.length < 8) {
      setMessage({ type: 'error', text: 'Please enter a valid phone number.' });
      return;
    }
    setCodeSent(true);
    setMessage({ type: 'success', text: 'Verification code sent! (Demo mode)' });
  };

  const handleOAuth = async (provider: string) => {
    setLoading(true);
    setMessage(null);
    if (provider === 'wechat' || provider === 'qq') {
      setMessage({ type: 'error', text: `${provider === 'wechat' ? 'WeChat' : 'QQ'} login requires app registration. Coming soon!` });
      setLoading(false);
      return;
    }
    const supabase = createClient();
    if (!supabase) {
      setMessage({ type: 'error', text: 'OAuth requires Supabase configuration.' });
      setLoading(false);
      return;
    }
    await supabase.auth.signInWithOAuth({
      provider: provider as any,
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${redirectTo}` },
    });
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
      {/* Mode tabs */}
      <div className="flex mb-8 bg-gray-100 rounded-xl p-1">
        {(['login', 'phone', 'signup'] as const).map((m) => (
          <button key={m} onClick={() => { setMode(m); setMessage(null); setCodeSent(false); }}
            className={`flex-1 py-2.5 text-sm font-medium rounded-lg transition-all ${
              mode === m ? 'bg-white text-garden-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}>
            {m === 'login' ? t.auth.signIn : m === 'phone' ? t.auth.phoneLogin : t.auth.signUp}
          </button>
        ))}
      </div>

      {message && (
        <div className={`p-3 rounded-xl text-sm mb-6 ${message.type === 'error' ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
          {message.text}
        </div>
      )}

      {/* Email / Password form */}
      {mode !== 'phone' && (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">{t.auth.email}</label>
            <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)}
              placeholder={t.auth.emailPlaceholder} required
              className="w-full h-12 px-4 border border-gray-300 rounded-xl text-sm bg-white text-gray-900 focus:border-garden-500 focus:ring-2 focus:ring-garden-100 outline-none transition-all" />
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">{t.auth.password}</label>
            <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)}
              placeholder={t.auth.passwordPlaceholder} required minLength={6}
              className="w-full h-12 px-4 border border-gray-300 rounded-xl text-sm bg-white text-gray-900 focus:border-garden-500 focus:ring-2 focus:ring-garden-100 outline-none transition-all" />
          </div>
          <button type="submit" disabled={loading}
            className="w-full h-12 bg-garden-600 text-white font-semibold rounded-xl hover:bg-garden-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed">
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                {mode === 'login' ? t.auth.signingIn : t.auth.creatingAccount}
              </span>
            ) : mode === 'login' ? t.auth.signIn : t.auth.createAccount}
          </button>
        </form>
      )}

      {/* Phone form */}
      {mode === 'phone' && (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-2">{t.auth.phoneLogin}</label>
            <div className="flex gap-2">
              <input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)}
                placeholder={t.auth.phonePlaceholder} required
                className="flex-1 h-12 px-4 border border-gray-300 rounded-xl text-sm bg-white text-gray-900 focus:border-garden-500 focus:ring-2 focus:ring-garden-100 outline-none transition-all" />
              <button type="button" onClick={handleSendCode} disabled={codeSent}
                className="px-4 h-12 bg-gray-100 text-gray-600 text-sm font-medium rounded-xl hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap">
                {codeSent ? '✓ ' + t.auth.sendCode : t.auth.sendCode}
              </button>
            </div>
          </div>
          <div>
            <label htmlFor="code" className="block text-sm font-medium text-gray-700 mb-2">{t.auth.codePlaceholder}</label>
            <input id="code" type="text" value={code} onChange={(e) => setCode(e.target.value)}
              placeholder={t.auth.codePlaceholder} required maxLength={6}
              className="w-full h-12 px-4 border border-gray-300 rounded-xl text-sm bg-white text-gray-900 focus:border-garden-500 focus:ring-2 focus:ring-garden-100 outline-none transition-all" />
          </div>
          <button type="submit" disabled={loading || !codeSent}
            className="w-full h-12 bg-garden-600 text-white font-semibold rounded-xl hover:bg-garden-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed">
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                {t.auth.signingIn}
              </span>
            ) : t.auth.signIn}
          </button>
        </form>
      )}

      {/* OAuth divider */}
      <div className="flex items-center gap-4 my-6">
        <div className="flex-1 h-px bg-gray-200" />
        <span className="text-xs text-gray-400">{t.auth.orContinueWith}</span>
        <div className="flex-1 h-px bg-gray-200" />
      </div>

      {/* OAuth buttons */}
      <div className="space-y-3">
        {/* WeChat */}
        <button onClick={() => handleOAuth('wechat')} disabled={loading}
          className="w-full h-12 flex items-center justify-center gap-3 border border-gray-300 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50">
          <img src="/qq-logo.png" className="w-5 h-5 object-contain" alt="WeChat" />
          WeChat
        </button>

        {/* QQ */}
        <button onClick={() => handleOAuth('qq')} disabled={loading}
          className="w-full h-12 flex items-center justify-center gap-3 border border-gray-300 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50">
          <img src="/wechat-logo.jpeg" className="w-5 h-5 object-contain" alt="QQ" />
          QQ
        </button>

        {/* Google */}
        <button onClick={() => handleOAuth('google')} disabled={loading}
          className="w-full h-12 flex items-center justify-center gap-3 border border-gray-300 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50">
          <svg className="w-5 h-5" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
          Google
        </button>

        {/* GitHub */}
        <button onClick={() => handleOAuth('github')} disabled={loading}
          className="w-full h-12 flex items-center justify-center gap-3 border border-gray-300 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50">
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg>
          GitHub
        </button>
      </div>
    </div>
  );
}

export default function AuthPage() {
  const t = useT();
  return (
    <div className="min-h-screen bg-gradient-to-br from-garden-50 via-white to-emerald-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-4">
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-gray-600 transition-colors">
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
            {t.common.back}
          </Link>
        </div>
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 text-garden-700 font-semibold text-xl">
            <svg className="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2v20M2 12h20" /><circle cx="12" cy="12" r="6" /></svg>
            {t.header.gardenAI}
          </Link>
        </div>
        <Suspense fallback={
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 flex items-center justify-center h-64">
            <div className="w-8 h-8 border-2 border-garden-600 border-t-transparent rounded-full animate-spin" />
          </div>
        }>
          <AuthForm />
        </Suspense>
        <p className="text-center text-xs text-gray-400 mt-6">{t.auth.terms}</p>
      </div>
    </div>
  );
}

