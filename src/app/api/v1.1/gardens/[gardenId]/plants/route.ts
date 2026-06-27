import { apiError, apiJson, requestId } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/auth';
import { createPlantSchema } from '@/lib/v11/schemas';
import { mapPlantRow, requireOwnedGarden } from '@/lib/v11/db';

export async function GET(request: Request, { params }: { params: { gardenId: string } }) {
  const id = requestId(request);
  try {
    const { supabase } = await requireUser();
    await requireOwnedGarden(supabase as any, params.gardenId);
    const { data, error } = await (supabase as any).from('garden_plants').select('*').eq('garden_id', params.gardenId).order('updated_at', { ascending: false });
    if (error) throw error;
    return apiJson({ plants: (data || []).map(mapPlantRow) }, 200, id);
  } catch (error) { return apiError(error, id); }
}

export async function POST(request: Request, { params }: { params: { gardenId: string } }) {
  const id = requestId(request);
  try {
    const body = createPlantSchema.parse(await request.json());
    const { supabase, user } = await requireUser();
    await requireOwnedGarden(supabase as any, params.gardenId);
    const { data, error } = await (supabase as any).from('garden_plants').insert({
      user_id: user.id,
      garden_id: params.gardenId,
      source_project_id: body.sourceProjectId || null,
      source_placement_code: body.sourcePlacementCode || null,
      plant_id: body.plantId,
      common_name: body.commonName,
      scientific_name: body.scientificName || null,
      cultivar: body.cultivar || null,
      photo_path: body.photoPath || null,
      planting_area: body.plantingArea || null,
      position: body.position,
      planted_at: body.plantedAt || null,
      nursery_size: body.nurserySize || null,
      quantity: body.quantity,
      stage: body.stage,
      light: body.light || null,
      water_group: body.waterGroup || null,
      health_status: body.healthStatus,
      notes: body.notes || null,
    }).select('*').single();
    if (error) throw error;
    return apiJson({ plant: mapPlantRow(data) }, 201, id);
  } catch (error) { return apiError(error, id); }
}
