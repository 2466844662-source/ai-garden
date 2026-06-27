import { apiError, apiJson, requestId } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/auth';
import { patchTaskSchema } from '@/lib/v11/schemas';
import { mapTaskRow, requireOwnedTask } from '@/lib/v11/db';

export async function PATCH(request: Request, { params }: { params: { taskId: string } }) {
  const id = requestId(request);
  try {
    const body = patchTaskSchema.parse(await request.json());
    const { supabase, user } = await requireUser();
    await requireOwnedTask(supabase as any, params.taskId);
    const now = new Date().toISOString();
    const updates: Record<string, unknown> =
      body.action === 'complete' ? { status: 'completed', completed_at: now } :
      body.action === 'skip' ? { status: 'skipped', skipped_at: now } :
      body.action === 'dismiss' ? { status: 'dismissed', dismissed_type: true } :
      { status: 'snoozed', snoozed_until: body.snoozedUntil };
    const { data, error } = await (supabase as any).from('care_tasks').update(updates).eq('id', params.taskId).select('*').single();
    if (error) throw error;
    await (supabase as any).from('care_events').insert({ user_id: user.id, care_task_id: params.taskId, event_type: body.action === 'complete' ? 'completed' : body.action === 'skip' ? 'skipped' : body.action === 'dismiss' ? 'dismissed' : 'snoozed', metadata: { requestId: id } });
    return apiJson({ task: mapTaskRow(data) }, 200, id);
  } catch (error) { return apiError(error, id); }
}
