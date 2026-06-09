'use client';

import { Suspense, useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { IconGlyph } from '@/components/EditorialUI';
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
    <div className="editorial-card p-5 sm:p-8">
      {/* Mode tabs */}
      <div className="mb-8 flex rounded-2xl bg-app-border/10 p-1">
        {(['login', 'phone', 'signup'] as const).map((m) => (
          <button key={m} onClick={() => { setMode(m); setMessage(null); setCodeSent(false); }}
            className={`min-h-11 flex-1 rounded-xl px-2 text-sm font-semibold transition-colors ${
              mode === m ? 'bg-white/10 text-app-primary shadow-glass-sm' : 'text-app-muted hover:bg-white/10 hover:text-app-text'
            }`}>
            {m === 'login' ? t.auth.signIn : m === 'phone' ? t.auth.phoneLogin : t.auth.signUp}
          </button>
        ))}
      </div>

      {message && (
        <div role={message.type === 'error' ? 'alert' : 'status'} aria-live="polite" className={`mb-6 ${message.type === 'error' ? 'status-error' : 'status-success'}`}>
          {message.text}
        </div>
      )}

      {/* Email / Password form */}
      {mode !== 'phone' && (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="email" className="mb-2 block text-sm font-semibold text-app-text">{t.auth.email}</label>
            <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)}
              placeholder={t.auth.emailPlaceholder} required
              className="input-field" />
          </div>
          <div>
            <label htmlFor="password" className="mb-2 block text-sm font-semibold text-app-text">{t.auth.password}</label>
            <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)}
              placeholder={t.auth.passwordPlaceholder} required minLength={6}
              className="input-field" />
          </div>
          <button type="submit" disabled={loading}
            className="btn-primary w-full">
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
            <label htmlFor="phone" className="mb-2 block text-sm font-semibold text-app-text">{t.auth.phoneLogin}</label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)}
                placeholder={t.auth.phonePlaceholder} required
                className="input-field flex-1" />
              <button type="button" onClick={handleSendCode} disabled={codeSent}
                className="btn-secondary whitespace-nowrap text-sm">
                {codeSent ? t.common.success : t.auth.sendCode}
              </button>
            </div>
          </div>
          <div>
            <label htmlFor="code" className="mb-2 block text-sm font-semibold text-app-text">{t.auth.codePlaceholder}</label>
            <input id="code" type="text" value={code} onChange={(e) => setCode(e.target.value)}
              placeholder={t.auth.codePlaceholder} required maxLength={6}
              className="input-field" />
          </div>
          <button type="submit" disabled={loading || !codeSent}
            className="btn-primary w-full">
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
      <div className="my-6 flex items-center gap-4">
        <div className="h-px flex-1 bg-app-border/20" />
        <span className="text-xs font-medium text-app-muted">{t.auth.orContinueWith}</span>
        <div className="h-px flex-1 bg-app-border/20" />
      </div>

      {/* OAuth buttons */}
      <div className="space-y-3">
        {/* WeChat */}
        <button onClick={() => handleOAuth('wechat')} disabled={loading}
          className="btn-secondary w-full text-sm text-app-text">
          <Image src="/wechat-logo.jpeg" className="h-5 w-5 object-contain" alt="WeChat" width={20} height={20} />
          WeChat
        </button>

        {/* QQ */}
        <button onClick={() => handleOAuth('qq')} disabled={loading}
          className="btn-secondary w-full text-sm text-app-text">
          <Image src="/qq-logo.png" className="h-5 w-5 object-contain" alt="QQ" width={20} height={20} />
          QQ
        </button>

        {/* Google */}
        <button onClick={() => handleOAuth('google')} disabled={loading}
          className="btn-secondary w-full text-sm text-app-text">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/10 text-xs font-semibold text-app-text">G</span>
          Google
        </button>

        {/* GitHub */}
        <button onClick={() => handleOAuth('github')} disabled={loading}
          className="btn-secondary w-full text-sm text-app-text">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-app-text text-xs font-semibold text-white">GH</span>
          GitHub
        </button>
      </div>
    </div>
  );
}

export default function AuthPage() {
  const t = useT();
  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-12" style={{ paddingTop: 'calc(3rem + env(safe-area-inset-top))', paddingBottom: 'calc(3rem + env(safe-area-inset-bottom))' }}>
      <div className="w-full max-w-md">
        <div className="mb-4">
          <Link href="/" className="btn-ghost -ml-4 text-sm">
            <IconGlyph name="arrow-left" className="h-4 w-4" />
            {t.common.back}
          </Link>
        </div>
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex min-h-11 items-center gap-2 rounded-2xl px-3 text-xl font-semibold text-app-text">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-app-primary/[0.15] text-app-primary">
              <IconGlyph name="leaf" className="h-5 w-5" />
            </span>
            {t.header.gardenAI}
          </Link>
        </div>
        <Suspense fallback={
          <div className="editorial-card flex h-64 items-center justify-center p-8" role="status" aria-live="polite">
            <div className="w-8 h-8 border-2 border-garden-600 border-t-transparent rounded-full animate-spin" />
          </div>
        }>
          <AuthForm />
        </Suspense>
        <p className="mt-6 text-center text-xs leading-5 text-app-muted">{t.auth.terms}</p>
      </div>
    </div>
  );
}
