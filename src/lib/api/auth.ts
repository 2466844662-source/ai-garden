import { ApiException } from './errors';
import { createClient } from '@/lib/supabase/server';

export async function requireUser() {
  const supabase = await createClient();
  if (!supabase) throw new ApiException(503, 'AUTH_NOT_CONFIGURED', 'Authentication is unavailable.');
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new ApiException(401, 'AUTH_REQUIRED', 'Authentication is required.');
  return { supabase, user };
}
