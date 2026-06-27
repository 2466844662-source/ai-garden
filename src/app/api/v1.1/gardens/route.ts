import { apiError, apiJson, requestId } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/auth';
import { createGardenSchema } from '@/lib/v11/schemas';
import { mapGardenRow } from '@/lib/v11/db';
import { inferClimateLabel } from '@/lib/v11/trends';

export async function GET(request: Request) {
  const id = requestId(request);
  try {
    const { supabase } = await requireUser();
    const { data, error } = await (supabase as any).from('user_gardens').select('*').order('updated_at', { ascending: false });
    if (error) throw error;
    return apiJson({ gardens: (data || []).map(mapGardenRow) }, 200, id);
  } catch (error) { return apiError(error, id); }
}

export async function POST(request: Request) {
  const id = requestId(request);
  try {
    const body = createGardenSchema.parse(await request.json());
    const { supabase, user } = await requireUser();
    let project: any = null;
    if (body.sourceProjectId) {
      const result = await supabase.from('garden_plans').select('id,title,location_data,climate_data,planting_placements,selected_plants,plant_recommendations').eq('id', body.sourceProjectId).maybeSingle();
      if (result.error) throw result.error;
      project = result.data;
    }
    const payload = {
      user_id: user.id,
      source_project_id: body.sourceProjectId || null,
      name: body.name || project?.title || 'My garden',
      region: body.region,
      timezone: body.timezone,
      location_data: Object.keys(body.location).length ? body.location : project?.location_data || {},
      climate_data: Object.keys(body.climate).length ? body.climate : project?.climate_data || {},
    };
    const { data: garden, error } = await (supabase as any).from('user_gardens').upsert(payload, { onConflict: 'user_id,source_project_id' }).select('*').single();
    if (error) throw error;

    if (project) {
      const plants = Array.isArray(project.planting_placements) ? project.planting_placements : [];
      const recommendations = Array.isArray(project.plant_recommendations) ? project.plant_recommendations : [];
      const rows = plants.map((placement: any) => {
        const rec = recommendations.find((item: any) => item?.plant?.id === placement.plantId || item?.id === placement.plantId);
        const plant = rec?.plant || rec || {};
        return {
          user_id: user.id,
          garden_id: garden.id,
          source_project_id: project.id,
          source_placement_code: placement.code || null,
          plant_id: placement.plantId,
          common_name: placement.label || plant.commonName || placement.plantId,
          scientific_name: plant.scientificName || null,
          planting_area: placement.areaId || null,
          position: { x: placement.x, y: placement.y, areaId: placement.areaId },
          quantity: placement.quantity || 1,
          stage: 'planned',
          light: plant.sunNeeds || null,
          water_group: plant.waterNeeds || null,
        };
      }).filter((row: any) => row.plant_id);
      if (rows.length) {
        const { error: plantError } = await (supabase as any).from('garden_plants').upsert(rows, { onConflict: 'user_id,garden_id,source_project_id,source_placement_code' });
        if (plantError) throw plantError;
      }
    }

    return apiJson({ garden: { ...mapGardenRow(garden), climateLabel: inferClimateLabel(garden.climate_data) } }, 201, id);
  } catch (error) { return apiError(error, id); }
}
