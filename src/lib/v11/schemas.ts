import { z } from 'zod';
import { californiaRegions } from './constants';

export const regionSchema = z.enum(californiaRegions);
const localizedText = z.object({ en: z.string().min(1).max(240), zh: z.string().min(1).max(240) }).strict();
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const path = z.string().max(500).refine((value) => !value.startsWith('data:') && !/^https?:/i.test(value), 'Storage path required');
const position = z.object({ x: z.number().min(0).max(100).optional(), y: z.number().min(0).max(100).optional(), areaId: z.string().max(100).optional() }).strict();

export const createGardenSchema = z.object({
  sourceProjectId: z.string().uuid().optional(),
  name: z.string().trim().min(1).max(120).optional(),
  region: regionSchema,
  timezone: z.string().trim().min(1).max(80).default('America/Los_Angeles'),
  location: z.record(z.unknown()).default({}),
  climate: z.record(z.unknown()).default({}),
}).strict();

export const createPlantSchema = z.object({
  sourceProjectId: z.string().uuid().optional(),
  sourcePlacementCode: z.string().trim().max(40).optional(),
  plantId: z.string().trim().min(1).max(120),
  commonName: z.string().trim().min(1).max(160),
  scientificName: z.string().trim().max(160).optional(),
  cultivar: z.string().trim().max(160).optional(),
  photoPath: path.optional(),
  plantingArea: z.string().trim().max(120).optional(),
  position: position.default({}),
  plantedAt: date.optional(),
  nurserySize: z.string().trim().max(80).optional(),
  quantity: z.number().int().min(1).max(1000).default(1),
  stage: z.enum(['planned','purchased','planted','establishment','mature','removed']).default('planned'),
  light: z.enum(['full','partial','shade']).optional(),
  waterGroup: z.string().trim().max(80).optional(),
  healthStatus: z.enum(['unknown','healthy','watch','stressed','dead']).default('unknown'),
  notes: z.string().trim().max(2000).optional(),
}).strict();

export const patchPlantSchema = createPlantSchema.partial().strict();

export const generateTasksSchema = z.object({
  from: date.optional(),
  horizonDays: z.number().int().min(1).max(120).default(30),
  includeWeatherRisks: z.boolean().default(false),
  weather: z.object({
    heatF: z.number().min(80).max(130).optional(),
    frostF: z.number().min(-20).max(40).optional(),
    rainInches: z.number().min(0).max(20).optional(),
    windMph: z.number().min(0).max(120).optional(),
    source: z.string().max(160).optional(),
  }).strict().optional(),
}).strict();

export const customTaskSchema = z.object({
  gardenPlantId: z.string().uuid().optional(),
  title: localizedText,
  description: localizedText,
  dueDate: date,
  priority: z.enum(['low','normal','high','urgent']).default('normal'),
  type: z.literal('custom').default('custom'),
}).strict();

export const patchTaskSchema = z.object({
  action: z.enum(['complete','skip','snooze','dismiss']),
  snoozedUntil: date.optional(),
}).strict().superRefine((value, ctx) => {
  if (value.action === 'snooze' && !value.snoozedUntil) ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'snoozedUntil is required for snooze', path: ['snoozedUntil'] });
});

export const trendsQuerySchema = z.object({
  region: regionSchema,
  style: z.string().trim().max(80).optional(),
  climate: z.string().trim().max(80).optional(),
  sun: z.enum(['full','partial','shade']).optional(),
  water: z.enum(['low','medium','high']).optional(),
  maintenance: z.enum(['low','medium','high','not-sure']).optional(),
  avoid: z.string().trim().max(500).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(12),
}).strict();

export const notificationPreferencesSchema = z.object({
  weeklySummary: z.boolean().optional(),
  urgentWeather: z.boolean().optional(),
  establishmentReminders: z.boolean().optional(),
  channels: z.object({ email: z.boolean().default(true), app: z.boolean().default(true), push: z.boolean().default(false) }).strict().optional(),
  quietHours: z.object({ start: z.string().regex(/^\d{2}:\d{2}$/), end: z.string().regex(/^\d{2}:\d{2}$/) }).strict().optional(),
  timezone: z.string().trim().min(1).max(80).optional(),
  unsubscribe: z.boolean().optional(),
}).strict();

