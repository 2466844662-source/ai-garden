import { apiError, apiJson, requestId } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/auth';
import { customTaskSchema, generateTasksSchema } from '@/lib/v11/schemas';
import { mapTaskRow, requireOwnedGarden } from '@/lib/v11/db';
import { generateCareTasks } from '@/lib/v11/care';
import { randomUUID } from 'crypto';

export async function GET(request: Request, { params }: { params: { gardenId: string } }) {
  const id = requestId(request);
  try {
    const { supabase } = await requireUser();
    await requireOwnedGarden(supabase as any, params.gardenId);
    const url = new URL(request.url);
    const status = url.searchParams.get('status');
    let query = (supabase as any).from('care_tasks').select('*').eq('garden_id', params.gardenId).order('due_date', { ascending: true });
    if (status) query = query.eq('status', status);
    const { data, error } = await query;
    if (error) throw error;
    return apiJson({ tasks: (data || []).map(mapTaskRow) }, 200, id);
  } catch (error) { return apiError(error, id); }
}

export async function POST(request: Request, { params }: { params: { gardenId: string } }) {
  const id = requestId(request);
  try {
    const url = new URL(request.url);
    const mode = url.searchParams.get('mode') || 'generate';
    const { supabase, user } = await requireUser();
    await requireOwnedGarden(supabase as any, params.gardenId);

    if (mode === 'custom') {
      const body = customTaskSchema.parse(await request.json());
      const { data, error } = await (supabase as any).from('care_tasks').insert({
        user_id: user.id,
        garden_id: params.gardenId,
        garden_plant_id: body.gardenPlantId || null,
        task_key: `custom:${randomUUID()}`,
        type: 'custom',
        title: body.title,
        description: body.description,
        due_date: body.dueDate,
        priority: body.priority,
        source: 'user',
      }).select('*').single();
      if (error) throw error;
      return apiJson({ task: mapTaskRow(data) }, 201, id);
    }

    const body = generateTasksSchema.parse(await request.json());
    const from = body.from || new Date().toISOString().slice(0, 10);
    const { data: plants, error: plantError } = await (supabase as any).from('garden_plants').select('id,plant_id,common_name,stage,planted_at,health_status,light,water_group').eq('garden_id', params.gardenId);
    if (plantError) throw plantError;
    const drafts = generateCareTasks({ gardenId: params.gardenId, plants: plants || [], from, horizonDays: body.horizonDays, includeWeatherRisks: body.includeWeatherRisks, weather: body.weather });
    const rows = drafts.map((task) => ({
      user_id: user.id,
      garden_id: params.gardenId,
      garden_plant_id: task.gardenPlantId || null,
      task_key: task.taskKey,
      type: task.type,
      title: task.title,
      description: task.description,
      due_date: task.dueDate,
      priority: task.priority,
      source: task.source,
      weather_context: task.weatherContext || {},
    }));
    if (!rows.length) return apiJson({ tasks: [] }, 201, id);
    const taskKeys = rows.map((row) => row.task_key);
    const { error } = await (supabase as any).from('care_tasks').upsert(rows, { onConflict: 'user_id,garden_id,task_key', ignoreDuplicates: true });
    if (error) throw error;
    const { data, error: readError } = await (supabase as any).from('care_tasks').select('*').eq('garden_id', params.gardenId).in('task_key', taskKeys).order('due_date', { ascending: true });
    if (readError) throw readError;
    return apiJson({ tasks: (data || []).map(mapTaskRow) }, 201, id);
  } catch (error) { return apiError(error, id); }
}
