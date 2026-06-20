export type QuotaState = { date: string; limit: 3; succeeded: number; reserved: number; remaining: number };
export async function readQuota(supabase: any): Promise<QuotaState> {
  const { data, error } = await supabase.rpc('generation_quota_state');
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  return { date: row?.quota_date || new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date()), limit: 3, succeeded: Number(row?.succeeded || 0), reserved: Number(row?.reserved || 0), remaining: Number(row?.remaining ?? 3) };
}
