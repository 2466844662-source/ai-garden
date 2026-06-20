'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { IconGlyph } from '@/components/EditorialUI';
import { createClient } from '@/lib/supabase/client';
import { useLang, useT } from '@/lib/i18n';

function safeNext(value: string | null) {
  return value && value.startsWith('/') && !value.startsWith('//') ? value : '/preview';
}

function getAuthErrorMessage(error: unknown, lang: string) {
  const message = error instanceof Error ? error.message : String(error || '');
  if (message === 'Load failed' || message.includes('Failed to fetch')) {
    return lang === 'zh' ? '登录服务暂时无法连接，请稍后重试。' : 'The sign-in service is unavailable. Please try again.';
  }
  return message;
}

function AuthForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNext(searchParams.get('next') || searchParams.get('redirect'));
  const t = useT();
  const [lang] = useLang();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const checkSession = async () => {
      const supabase = createClient();
      if (!supabase) return;
      const { data: { session } } = await supabase.auth.getSession();
      if (session) router.replace(next);
    };
    void checkSession();
  }, [next, router]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const supabase = createClient();
      if (!supabase) throw new Error(lang === 'zh' ? '本地环境尚未配置 Supabase Magic Link。' : 'Supabase Magic Link is not configured in this environment.');
      sessionStorage.setItem('garden-ai-draft-return-v1', next);
      const callback = new URL('/auth/callback', window.location.origin);
      callback.searchParams.set('next', next);
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: callback.toString(), shouldCreateUser: true },
      });
      if (error) throw error;
      setSent(true);
    } catch (error) {
      setMessage(getAuthErrorMessage(error, lang) || t.auth.authError);
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <div className="editorial-card p-6 text-center sm:p-8" role="status" aria-live="polite">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-app-primary/[0.10] text-app-primary">
          <IconGlyph name="check" />
        </span>
        <h1 className="mt-5 text-2xl font-semibold text-app-text">{lang === 'zh' ? '查看你的邮箱' : 'Check your email'}</h1>
        <p className="mt-2 text-sm leading-6 text-app-muted">
          {lang === 'zh' ? `登录链接已发送至 ${email}。打开链接后会回到当前花园草稿。` : `We sent a sign-in link to ${email}. It will return you to your current garden draft.`}
        </p>
        <button type="button" onClick={() => { setSent(false); setMessage(null); }} className="btn-secondary mt-6 w-full">
          {lang === 'zh' ? '更换邮箱' : 'Use a different email'}
        </button>
      </div>
    );
  }

  return (
    <div className="editorial-card p-6 sm:p-8">
      <p className="section-eyebrow">{lang === 'zh' ? '保存并生成' : 'Save and generate'}</p>
      <h1 className="mt-2 text-3xl font-semibold leading-tight text-app-text">{lang === 'zh' ? '用邮箱继续' : 'Continue with email'}</h1>
      <p className="mt-3 text-sm leading-6 text-app-muted">
        {lang === 'zh' ? '我们只使用安全登录链接。登录后会恢复你已完成的照片、偏好、蒙版和点位。' : 'We use a secure magic link. Your photo, preferences, mask, and placements stay in this draft.'}
      </p>
      {message && <div className="status-error mt-5" role="alert">{message}</div>}
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="email" className="mb-2 block text-sm font-semibold text-app-text">{t.auth.email}</label>
          <input id="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder={t.auth.emailPlaceholder} required className="input-field" />
        </div>
        <button type="submit" disabled={loading || !email.trim()} className="btn-primary w-full">
          {loading ? (lang === 'zh' ? '正在发送…' : 'Sending…') : (lang === 'zh' ? '发送登录链接' : 'Send magic link')}
        </button>
      </form>
    </div>
  );
}

export default function AuthPage() {
  const t = useT();
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <Link href="/" className="btn-ghost -ml-4 mb-5 text-sm"><IconGlyph name="arrow-left" />{t.common.back}</Link>
        <Link href="/" className="mb-7 flex items-center justify-center gap-2 text-xl font-semibold text-app-text">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-app-primary/[0.15] text-app-primary"><IconGlyph name="leaf" /></span>
          {t.header.gardenAI}
        </Link>
        <Suspense fallback={<div className="editorial-card h-72 animate-pulse" />}><AuthForm /></Suspense>
        <p className="mt-6 text-center text-xs leading-5 text-app-muted">{t.auth.terms}</p>
      </div>
    </main>
  );
}
