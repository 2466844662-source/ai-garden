import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const requestedNext = searchParams.get('next') ?? '/';
  const allowed = ['/preview', '/summary', '/projects', '/preferences', '/suggestions'];
  const next = allowed.some((path) => requestedNext === path || requestedNext.startsWith(`${path}?`)) ? requestedNext : '/';

  if (code) {
    const supabase = await createClient();
    // If Supabase not configured, just redirect
    if (supabase) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        return NextResponse.redirect(new URL(next, origin));
      }
    } else {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/auth?error=Auth failed`);
}
