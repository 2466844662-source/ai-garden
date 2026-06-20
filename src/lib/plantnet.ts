import type { IdentifiedPlant } from '@/types';

export type PlantNetStatus = 'idle' | 'loading' | 'success' | 'error';

export async function identifyPlant(imageFile: File): Promise<IdentifiedPlant[]> {
  const form = new FormData();
  form.append('image', imageFile);
  const response = await fetch('/api/v1/plant-identification', { method: 'POST', body: form });
  const payload = await response.json().catch(() => null) as { plants?: Array<Omit<IdentifiedPlant, 'selected'>>; error?: { message?: string } } | null;
  if (!response.ok) throw new Error(payload?.error?.message || 'Plant identification did not complete.');
  return (payload?.plants || []).map((plant, index) => ({ ...plant, selected: index === 0 }));
}
