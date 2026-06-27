import { apiError, apiJson, ApiException, requestId } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/auth';
import { patchPlantSchema } from '@/lib/v11/schemas';
import { mapPlantRow, requireOwnedGarden } from '@/lib/v11/db';

export async function PATCH(request: Request, { params }: { params: { gardenId: string; plantRowId: string } }) {
  const id = requestId(request);
  try {
    const body = patchPlantSchema.parse(await request.json());
    const { supabase } = await requireUser();
    await requireOwnedGarden(supabase as any, params.gardenId);
    const payload: Record<string, unknown> = {};
    if (body.sourceProjectId !== undefined) payload.source_project_id = body.sourceProjectId;
    if (body.sourcePlacementCode !== undefined) payload.source_placement_code = body.sourcePlacementCode;
    if (body.plantId !== undefined) payload.plant_id = body.plantId;
    if (body.commonName !== undefined) payload.common_name = body.commonName;
    if (body.scientificName !== undefined) payload.scientific_name = body.scientificName;
    if (body.cultivar !== undefined) payload.cultivar = body.cultivar;
    if (body.photoPath !== undefined) payload.photo_path = body.photoPath;
    if (body.plantingArea !== undefined) payload.planting_area = body.plantingArea;
    if (body.position !== undefined) payload.position = body.position;
    if (body.plantedAt !== undefined) payload.planted_at = body.plantedAt;
    if (body.nurserySize !== undefined) payload.nursery_size = body.nurserySize;
    if (body.quantity !== undefined) payload.quantity = body.quantity;
    if (body.stage !== undefined) {
      payload.stage = body.stage;
      if (body.stage === 'removed') payload.removed_at = new Date().toISOString();
    }
    if (body.light !== undefined) payload.light = body.light;
    if (body.waterGroup !== undefined) payload.water_group = body.waterGroup;
    if (body.healthStatus !== undefined) payload.health_status = body.healthStatus;
    if (body.notes !== undefined) payload.notes = body.notes;
    if (!Object.keys(payload).length) throw new ApiException(422, 'NO_CHANGES', 'No plant changes were submitted.');
    const { data, error } = await (supabase as any).from('garden_plants').update(payload).eq('garden_id', params.gardenId).eq('id', params.plantRowId).select('*').maybeSingle();
    if (error) throw error;
    if (!data) throw new ApiException(404, 'GARDEN_PLANT_NOT_FOUND', 'Garden plant not found.');
    return apiJson({ plant: mapPlantRow(data) }, 200, id);
  } catch (error) { return apiError(error, id); }
}

export async function DELETE(request: Request, { params }: { params: { gardenId: string; plantRowId: string } }) {
  const id = requestId(request);
  try {
    const { supabase } = await requireUser();
    await requireOwnedGarden(supabase as any, params.gardenId);
    const { data, error } = await (supabase as any).from('garden_plants').update({ stage: 'removed', removed_at: new Date().toISOString() }).eq('garden_id', params.gardenId).eq('id', params.plantRowId).select('*').maybeSingle();
    if (error) throw error;
    if (!data) throw new ApiException(404, 'GARDEN_PLANT_NOT_FOUND', 'Garden plant not found.');
    return apiJson({ plant: mapPlantRow(data) }, 200, id);
  } catch (error) { return apiError(error, id); }
}
