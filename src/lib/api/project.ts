import { ApiException } from './errors';

export function assertOwnedPath(path: string, userId: string, projectId: string, kind?: 'original'|'mask'|'preview') {
  const prefix = `${userId}/${projectId}/${kind ? `${kind}/` : ''}`;
  if (!path.startsWith(prefix) || path.includes('..') || path.includes('\\')) throw new ApiException(422, 'INVALID_ASSET_PATH', 'Asset path is invalid.');
}

export async function listAllObjects(storage: { list: (path: string, options?: object) => Promise<{ data: Array<{ name: string; id?: string }> | null; error: unknown }> }, prefix: string) {
  const paths: string[] = [];
  async function walk(path: string) {
    const { data, error } = await storage.list(path, { limit: 1000 });
    if (error) throw error;
    for (const item of data || []) {
      const child = `${path}/${item.name}`;
      if (item.id) paths.push(child); else await walk(child);
    }
  }
  await walk(prefix);
  return paths;
}
