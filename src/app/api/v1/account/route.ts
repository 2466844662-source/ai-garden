import { apiError, ApiException, requestId } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/auth';
import { deleteAccountSchema } from '@/lib/api/schemas';
import { createAdminClient } from '@/lib/supabase/admin';
import { listAllObjects } from '@/lib/api/project';

export async function DELETE(request: Request) {
  const id = requestId(request);
  try {
    deleteAccountSchema.parse(await request.json());
    const { user } = await requireUser();
    if (!user.last_sign_in_at || Date.now() - new Date(user.last_sign_in_at).getTime() > 15 * 60 * 1000) throw new ApiException(401, 'RECENT_AUTH_REQUIRED', 'Please sign in again before deleting the account.');
    const admin = createAdminClient();
    if (!admin) throw new ApiException(503, 'BACKEND_NOT_CONFIGURED', 'Account deletion is unavailable.');
    const audit = await admin.from('deletion_audits').insert({ user_id: user.id, target_type: 'account', target_id: user.id, status: 'started' } as any).select('id').single();
    try {
      const paths = await listAllObjects(admin.storage.from('garden-assets') as any, user.id);
      if (paths.length) { const removed = await admin.storage.from('garden-assets').remove(paths); if (removed.error) throw removed.error; }
      const jobs = await admin.from('generation_jobs').delete().eq('user_id', user.id); if (jobs.error) throw jobs.error;
      const plans = await admin.from('garden_plans').delete().eq('user_id', user.id); if (plans.error) throw plans.error;
      await admin.from('user_profiles').delete().eq('user_id', user.id);
      const deleted = await admin.auth.admin.deleteUser(user.id); if (deleted.error && !/not found/i.test(deleted.error.message)) throw deleted.error;
      if (audit.data) await admin.from('deletion_audits').update({ status: 'completed', completed_at: new Date().toISOString() } as any).eq('id', audit.data.id);
    } catch {
      if (audit.data) await admin.from('deletion_audits').update({ status: 'failed', error_code: 'ACCOUNT_DELETE_FAILED' } as any).eq('id', audit.data.id);
      throw new ApiException(502, 'ACCOUNT_DELETE_FAILED', 'Account deletion did not complete and can be retried.');
    }
    return new Response(null, { status: 204, headers: { 'x-request-id': id } });
  } catch (error) { return apiError(error, id); }
}
