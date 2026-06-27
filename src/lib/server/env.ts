import { z } from 'zod';

const placeholder = (value?: string) => !value || value.startsWith('your_');

const schema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(20),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20),
  OPENAI_API_KEY: z.string().min(20),
  OPENAI_IMAGE_MODEL: z.string().min(1),
  DASHSCOPE_API_KEY: z.string().min(10),
  DASHSCOPE_IMAGE_EDIT_MODEL: z.string().min(1),
  PLANTNET_API_KEY: z.string().min(10),
  GARDEN_GEN_IMPROVEMENTS_ENABLED: z.enum(['true', 'false']).default('false'),
  GARDEN_IMAGE_PROVIDER: z.enum(['openai-primary', 'dashscope']).default('openai-primary'),
});

export type ServerEnv = z.infer<typeof schema>;

export function getServerEnv(options: { requireProviders?: boolean } = {}): Partial<ServerEnv> {
  const raw = {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    OPENAI_API_KEY: process.env.OPENAI_API_KEY,
    OPENAI_IMAGE_MODEL: process.env.OPENAI_IMAGE_MODEL,
    DASHSCOPE_API_KEY: process.env.DASHSCOPE_API_KEY,
    DASHSCOPE_IMAGE_EDIT_MODEL: process.env.DASHSCOPE_IMAGE_EDIT_MODEL,
    PLANTNET_API_KEY: process.env.PLANTNET_API_KEY,
    GARDEN_GEN_IMPROVEMENTS_ENABLED: process.env.GARDEN_GEN_IMPROVEMENTS_ENABLED === 'true' ? 'true' as const : 'false' as const,
    GARDEN_IMAGE_PROVIDER: process.env.GARDEN_IMAGE_PROVIDER === 'dashscope' ? 'dashscope' as const : 'openai-primary' as const,
  };
  const production = process.env.NODE_ENV === 'production';
  if (production || options.requireProviders) {
    const required = options.requireProviders ? raw : raw;
    const parsed = schema.safeParse(required);
    if (!parsed.success || Object.values(required).some((value) => placeholder(value))) {
      throw new Error('SERVER_ENV_INVALID');
    }
    return parsed.data;
  }
  return raw;
}
