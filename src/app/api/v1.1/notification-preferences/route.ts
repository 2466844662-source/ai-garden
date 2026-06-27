import { apiError, apiJson, requestId } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/auth';
import { notificationPreferencesSchema } from '@/lib/v11/schemas';

function mapPrefs(row: any) {
  return {
    weeklySummary: row.weekly_summary,
    urgentWeather: row.urgent_weather,
    establishmentReminders: row.establishment_reminders,
    channels: row.channels,
    quietHours: row.quiet_hours,
    timezone: row.timezone,
    unsubscribedAt: row.unsubscribed_at,
    updatedAt: row.updated_at,
  };
}

export async function GET(request: Request) {
  const id = requestId(request);
  try {
    const { supabase, user } = await requireUser();
    const { data, error } = await (supabase as any).from('notification_preferences').upsert({ user_id: user.id }, { onConflict: 'user_id' }).select('*').single();
    if (error) throw error;
    return apiJson({ preferences: mapPrefs(data) }, 200, id);
  } catch (error) { return apiError(error, id); }
}

export async function PATCH(request: Request) {
  const id = requestId(request);
  try {
    const body = notificationPreferencesSchema.parse(await request.json());
    const { supabase, user } = await requireUser();
    const payload: Record<string, unknown> = { user_id: user.id };
    if (body.weeklySummary !== undefined) payload.weekly_summary = body.weeklySummary;
    if (body.urgentWeather !== undefined) payload.urgent_weather = body.urgentWeather;
    if (body.establishmentReminders !== undefined) payload.establishment_reminders = body.establishmentReminders;
    if (body.channels) payload.channels = body.channels;
    if (body.quietHours) payload.quiet_hours = body.quietHours;
    if (body.timezone) payload.timezone = body.timezone;
    if (body.unsubscribe !== undefined) payload.unsubscribed_at = body.unsubscribe ? new Date().toISOString() : null;
    const { data, error } = await (supabase as any).from('notification_preferences').upsert(payload, { onConflict: 'user_id' }).select('*').single();
    if (error) throw error;
    return apiJson({ preferences: mapPrefs(data) }, 200, id);
  } catch (error) { return apiError(error, id); }
}
