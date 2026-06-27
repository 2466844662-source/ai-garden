import { ApiException } from '@/lib/api/errors';

export async function requireOwnedGarden(supabase: any, gardenId: string) {
  const { data, error } = await supabase.from('user_gardens').select('*').eq('id', gardenId).maybeSingle();
  if (error) throw error;
  if (!data) throw new ApiException(404, 'GARDEN_NOT_FOUND', 'Garden not found.');
  return data;
}

export async function requireOwnedTask(supabase: any, taskId: string) {
  const { data, error } = await supabase.from('care_tasks').select('*').eq('id', taskId).maybeSingle();
  if (error) throw error;
  if (!data) throw new ApiException(404, 'CARE_TASK_NOT_FOUND', 'Care task not found.');
  return data;
}

export function mapGardenRow(row: any) {
  return {
    id: row.id,
    sourceProjectId: row.source_project_id,
    name: row.name,
    region: row.region,
    timezone: row.timezone,
    location: row.location_data,
    climate: row.climate_data,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapPlantRow(row: any) {
  return {
    id: row.id,
    gardenId: row.garden_id,
    sourceProjectId: row.source_project_id,
    sourcePlacementCode: row.source_placement_code,
    plantId: row.plant_id,
    commonName: row.common_name,
    scientificName: row.scientific_name,
    cultivar: row.cultivar,
    photoPath: row.photo_path,
    plantingArea: row.planting_area,
    position: row.position,
    plantedAt: row.planted_at,
    nurserySize: row.nursery_size,
    quantity: row.quantity,
    stage: row.stage,
    light: row.light,
    waterGroup: row.water_group,
    healthStatus: row.health_status,
    notes: row.notes,
    lastPhotoPath: row.last_photo_path,
    removedAt: row.removed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapTaskRow(row: any) {
  return {
    id: row.id,
    gardenId: row.garden_id,
    gardenPlantId: row.garden_plant_id,
    taskKey: row.task_key,
    type: row.type,
    title: row.title,
    description: row.description,
    dueDate: row.due_date,
    priority: row.priority,
    status: row.status,
    source: row.source,
    ruleVersion: row.rule_version,
    weatherContext: row.weather_context,
    snoozedUntil: row.snoozed_until,
    completedAt: row.completed_at,
    skippedAt: row.skipped_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
