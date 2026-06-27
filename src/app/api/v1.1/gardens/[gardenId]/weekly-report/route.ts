import { apiError, apiJson, requestId } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/auth';
import { requireOwnedGarden } from '@/lib/v11/db';
import { summarizeWeeklyReport } from '@/lib/v11/care';

function monday(date: Date) {
  const copy = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = copy.getUTCDay() || 7;
  copy.setUTCDate(copy.getUTCDate() - day + 1);
  return copy.toISOString().slice(0, 10);
}

function addDays(date: string, days: number) {
  const copy = new Date(`${date}T00:00:00.000Z`);
  copy.setUTCDate(copy.getUTCDate() + days);
  return copy.toISOString().slice(0, 10);
}

export async function POST(request: Request, { params }: { params: { gardenId: string } }) {
  const id = requestId(request);
  try {
    const { supabase, user } = await requireUser();
    await requireOwnedGarden(supabase as any, params.gardenId);
    const url = new URL(request.url);
    const weekStart = url.searchParams.get('weekStart') || monday(new Date());
    const weekEnd = addDays(weekStart, 6);
    const [{ data: tasks, error: taskError }, { data: plants, error: plantError }] = await Promise.all([
      (supabase as any).from('care_tasks').select('status,due_date,priority,title,type').eq('garden_id', params.gardenId).lte('due_date', weekEnd),
      (supabase as any).from('garden_plants').select('id,plant_id,common_name,stage,planted_at,health_status,light,water_group').eq('garden_id', params.gardenId),
    ]);
    if (taskError) throw taskError;
    if (plantError) throw plantError;
    const content = summarizeWeeklyReport({ weekStart, weekEnd, tasks: tasks || [], plants: plants || [] });
    const { data, error } = await (supabase as any).from('weekly_reports').upsert({
      user_id: user.id,
      garden_id: params.gardenId,
      week_start: weekStart,
      week_end: weekEnd,
      content,
    }, { onConflict: 'user_id,garden_id,week_start' }).select('*').single();
    if (error) throw error;
    return apiJson({ report: { id: data.id, gardenId: data.garden_id, weekStart: data.week_start, weekEnd: data.week_end, content: data.content, createdAt: data.created_at } }, 201, id);
  } catch (error) { return apiError(error, id); }
}
