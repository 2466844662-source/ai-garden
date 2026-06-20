const sensitive = /image|url|prompt|notes?|email|zip|token|authorization|cookie|secret/i;
export function sanitize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sanitize);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, sensitive.test(key) ? '[REDACTED]' : sanitize(item)]));
  if (typeof value === 'string' && (/^data:image|https?:\/\/|bearer\s/i.test(value) || /@/.test(value))) return '[REDACTED]';
  return value;
}
export function logServerEvent(event: string, context: Record<string, unknown>) {
  console.info(JSON.stringify({ event, ...(sanitize(context) as Record<string, unknown>) }));
}
