import type { createClient } from '@/lib/supabase/client';

const GARDEN_ASSETS_BUCKET = 'garden-assets';
const STORAGE_REF_PREFIX = `storage:${GARDEN_ASSETS_BUCKET}:`;

type SupabaseClient = NonNullable<ReturnType<typeof createClient>>;

function extensionForContentType(contentType: string) {
  if (contentType.includes('jpeg') || contentType.includes('jpg')) return 'jpg';
  if (contentType.includes('webp')) return 'webp';
  return 'png';
}

function storageRefForPath(path: string) {
  return `${STORAGE_REF_PREFIX}${path}`;
}

export function isGardenAssetRef(value?: string | null) {
  return Boolean(value?.startsWith(STORAGE_REF_PREFIX));
}

export async function uploadGardenAsset({
  supabase,
  userId,
  dataUrl,
  kind,
}: {
  supabase: SupabaseClient;
  userId: string;
  dataUrl?: string | null;
  kind: 'original' | 'preview';
}) {
  if (!dataUrl) return null;
  if (!dataUrl.startsWith('data:image')) return dataUrl;

  const blob = await fetch(dataUrl).then((response) => response.blob());
  const extension = extensionForContentType(blob.type);
  const path = `${userId}/${Date.now()}-${kind}.${extension}`;
  const { error } = await supabase.storage.from(GARDEN_ASSETS_BUCKET).upload(path, blob, {
    contentType: blob.type || 'image/png',
    upsert: true,
  });

  if (error) throw error;
  return storageRefForPath(path);
}

export async function createGardenAssetSignedUrl(supabase: SupabaseClient, ref?: string | null) {
  if (!ref) return null;
  if (!isGardenAssetRef(ref)) return ref;

  const path = ref.slice(STORAGE_REF_PREFIX.length);
  const { data, error } = await supabase.storage.from(GARDEN_ASSETS_BUCKET).createSignedUrl(path, 60 * 60);
  if (error) return null;
  return data.signedUrl;
}
