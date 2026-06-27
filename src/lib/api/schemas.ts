import { z } from 'zod';
import type { Json } from '@/lib/supabase/types';

const json: z.ZodType<Json> = z.lazy(() => z.union([z.string(), z.number(), z.boolean(), z.null(), z.array(json), z.record(json)]));
const path = z.string().max(500).refine((v) => !v.startsWith('data:') && !/^https?:/i.test(v), 'Storage path required');
const point = z.object({ x: z.number().min(0).max(100), y: z.number().min(0).max(100) }).strict();
const photoPerspective = z.enum(['front','left-oblique','right-oblique','steep-side']);
const layoutIntent = z.enum(['diagonal-layered','s-curve-drift','corner-anchor','border-rhythm']);
const placement = z.object({
  code: z.string().min(1).max(20), plantId: z.string().min(1).max(120), label: z.string().max(120),
  x: z.number().min(0).max(100), y: z.number().min(0).max(100), labelX: z.number().min(0).max(100), labelY: z.number().min(0).max(100),
  layer: z.enum(['background','main','mid','groundcover','edge','focal']), quantity: z.number().int().min(1).max(100),
  spacingCm: z.tuple([z.number().positive(), z.number().positive()]), reason: z.string().max(1000),
  matureSpreadCm: z.tuple([z.number().positive(), z.number().positive()]).optional(), areaId: z.string().max(100).optional(),
  clusterRadius: z.number().positive().optional(), row: z.enum(['back','middle','front']).optional(), plantingPattern: z.enum(['single','group','drift','edge-line']).optional(),
  groundX: z.number().min(0).max(100).optional(), groundY: z.number().min(0).max(100).optional(), layoutIntent: layoutIntent.optional(), photoPerspective: photoPerspective.optional(),
}).strict();
const renderItem = z.object({ plantId: z.string().min(1), x: z.number().min(0).max(100), y: z.number().min(0).max(100) }).passthrough();
const renderPlan = z.object({
  items: z.array(renderItem).min(1).max(50),
  allowedPlantIds: z.array(z.string()).min(1).max(50),
  maskRequired: z.literal(true),
  constraints: z.array(z.string()).max(30),
  perspective: z.object({
    photoPerspective,
    layoutIntent,
    nearEdge: z.tuple([point, point]),
    farEdge: z.tuple([point, point]),
  }).strict().optional(),
}).strict();

export const createProjectSchema = z.object({ title: z.string().trim().min(1).max(120).optional(), draftVersion: z.literal(1) }).strict();
export const updateProjectSchema = z.object({
  updatedAt: z.string().datetime(), title: z.string().trim().min(1).max(120).optional(), status: z.enum(['draft','ready']).optional(),
  location: json.optional(), climate: json.optional(), preferences: json.optional(), scene: json.optional(), identifiedPlants: z.array(json).max(100).optional(),
  recommendations: z.array(json).max(100).optional(), concept: json.optional(), perspective: z.object({ points: z.array(point).min(4).max(8), source: z.enum(['manual','ai']), semantic: z.literal('back-left-back-right-front-right-front-left').optional(), photoPerspective: photoPerspective.optional() }).strict().optional(),
  placements: z.array(placement).min(1).max(100).optional(), analysis: json.optional(), renderPlan: renderPlan.optional(),
  originalPath: path.optional(), maskPath: path.optional(),
}).strict();
export const assetSchema = z.object({ kind: z.enum(['original','mask']), contentType: z.enum(['image/jpeg','image/png','image/webp']), sizeBytes: z.number().int().positive().max(10 * 1024 * 1024), width: z.number().int().positive().max(4096), height: z.number().int().positive().max(4096), checksum: z.string().regex(/^[a-fA-F0-9]{64}$/) }).strict();
export const generationSchema = z.object({ projectId: z.string().uuid(), feedback: z.object({ rating: z.enum(['love','okay','revise']), reasons: z.array(z.string().max(120)).max(10), notes: z.string().max(1000) }).strict().optional() }).strict();
export const deleteAccountSchema = z.object({ confirmation: z.literal('DELETE') }).strict();
