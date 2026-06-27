import type { Plant } from '@/types';
import { californiaPlants } from '@/lib/plants';

export type GardenPlantForCare = {
  id: string;
  plant_id: string;
  common_name: string;
  stage: 'planned'|'purchased'|'planted'|'establishment'|'mature'|'removed';
  planted_at: string | null;
  health_status: 'unknown'|'healthy'|'watch'|'stressed'|'dead';
  light: 'full'|'partial'|'shade'|null;
  water_group: string | null;
};

export type CareTaskDraft = {
  gardenPlantId?: string;
  taskKey: string;
  type: 'establishment_check'|'watering'|'fertilizing'|'pruning'|'pinching'|'weeding'|'mulching'|'repotting'|'bloom'|'dormancy'|'frost'|'heat'|'rain'|'wind'|'pest_watch'|'custom';
  title: { en: string; zh: string };
  description: { en: string; zh: string };
  dueDate: string;
  priority: 'low'|'normal'|'high'|'urgent';
  source: 'rule'|'weather'|'user';
  weatherContext?: Record<string, unknown>;
};

export type WeatherRiskInput = {
  heatF?: number;
  frostF?: number;
  rainInches?: number;
  windMph?: number;
  source?: string;
};

const dayMs = 24 * 60 * 60 * 1000;
const establishmentOffsets = [1, 3, 7, 14, 30, 60, 90];

function isoDate(value: Date) {
  return value.toISOString().slice(0, 10);
}

function addDays(start: string, days: number) {
  return isoDate(new Date(new Date(`${start}T00:00:00.000Z`).getTime() + days * dayMs));
}

function between(date: string, from: string, through: string) {
  return date >= from && date <= through;
}

function plantMeta(plantId: string): Plant | undefined {
  return californiaPlants.find((plant) => plant.id === plantId);
}

function waterCadence(plant?: Plant) {
  if (!plant) return { everyDays: 7, zh: '每周', en: 'weekly' };
  if (plant.waterNeeds === 'high') return { everyDays: 4, zh: '每 4 天', en: 'every 4 days' };
  if (plant.waterNeeds === 'medium') return { everyDays: 7, zh: '每周', en: 'weekly' };
  return { everyDays: 10, zh: '每 10 天', en: 'every 10 days' };
}

export function generateCareTasks(input: {
  gardenId: string;
  plants: GardenPlantForCare[];
  from: string;
  horizonDays: number;
  includeWeatherRisks?: boolean;
  weather?: WeatherRiskInput;
}) {
  const through = addDays(input.from, input.horizonDays);
  const tasks: CareTaskDraft[] = [];

  for (const gardenPlant of input.plants) {
    if (gardenPlant.stage === 'removed' || gardenPlant.health_status === 'dead') continue;
    const meta = plantMeta(gardenPlant.plant_id);

    if (gardenPlant.planted_at && ['planted', 'establishment'].includes(gardenPlant.stage)) {
      for (const offset of establishmentOffsets) {
        const dueDate = addDays(gardenPlant.planted_at, offset);
        if (!between(dueDate, input.from, through)) continue;
        tasks.push({
          gardenPlantId: gardenPlant.id,
          taskKey: `plant:${gardenPlant.id}:establishment:${offset}`,
          type: 'establishment_check',
          title: { en: `Check ${gardenPlant.common_name} establishment`, zh: `检查 ${gardenPlant.common_name} 建植状态` },
          description: {
            en: 'Check soil moisture, leaf stress, mulch coverage, and whether deep watering is still needed. Do not use this as an exact irrigation amount.',
            zh: '检查土壤湿度、叶片压力、覆盖物和是否仍需深浇；不要把它当作精确灌溉量。',
          },
          dueDate,
          priority: offset <= 7 ? 'high' : 'normal',
          source: 'rule',
        });
      }
    }

    if (gardenPlant.stage !== 'planned') {
      const cadence = waterCadence(meta);
      tasks.push({
        gardenPlantId: gardenPlant.id,
        taskKey: `plant:${gardenPlant.id}:watering:${input.from}:${cadence.everyDays}`,
        type: 'watering',
        title: { en: `Water check for ${gardenPlant.common_name}`, zh: `${gardenPlant.common_name} 浇水检查` },
        description: {
          en: `Use a ${cadence.en} check as a conservative reminder. Adjust by soil moisture, shade, mulch, and local restrictions.`,
          zh: `按${cadence.zh}检查作为保守提醒；根据土壤湿度、遮阴、覆盖物和当地限水要求调整。`,
        },
        dueDate: input.from,
        priority: meta?.waterNeeds === 'high' ? 'high' : 'normal',
        source: 'rule',
      });
    }

    if (meta?.maintenance !== 'low' || gardenPlant.health_status === 'watch' || gardenPlant.health_status === 'stressed') {
      tasks.push({
        gardenPlantId: gardenPlant.id,
        taskKey: `plant:${gardenPlant.id}:pest-watch:${input.from}`,
        type: 'pest_watch',
        title: { en: `Inspect ${gardenPlant.common_name}`, zh: `观察 ${gardenPlant.common_name}` },
        description: {
          en: 'Look for pest damage, leaf spots, dieback, and irrigation stress. Escalate to a local professional if symptoms spread.',
          zh: '查看虫害、叶斑、枯梢和灌溉压力；症状扩散时请咨询当地专业人士。',
        },
        dueDate: addDays(input.from, 3),
        priority: gardenPlant.health_status === 'stressed' ? 'high' : 'normal',
        source: 'rule',
      });
    }
  }

  if (input.includeWeatherRisks && input.weather) {
    const weatherContext = { ...input.weather };
    if (input.weather.heatF && input.weather.heatF >= 95) {
      tasks.push({
        taskKey: `garden:${input.gardenId}:weather:heat:${input.from}`,
        type: 'heat',
        title: { en: 'Heat risk check', zh: '高温风险检查' },
        description: { en: 'Check young plants and containers before peak heat. Add shade or water only when soil moisture supports it.', zh: '高温前检查幼苗和容器植物；只有土壤湿度支持时才补水或遮阴。' },
        dueDate: input.from,
        priority: 'urgent',
        source: 'weather',
        weatherContext,
      });
    }
    if (input.weather.frostF && input.weather.frostF <= 36) {
      tasks.push({
        taskKey: `garden:${input.gardenId}:weather:frost:${input.from}`,
        type: 'frost',
        title: { en: 'Frost protection check', zh: '霜冻防护检查' },
        description: { en: 'Protect tender plants and succulents. Avoid pruning frost damage until the risk window passes.', zh: '保护嫩枝和多肉植物；霜冻窗口结束前不要急于修剪冻伤部位。' },
        dueDate: input.from,
        priority: 'urgent',
        source: 'weather',
        weatherContext,
      });
    }
    if (input.weather.rainInches && input.weather.rainInches >= 1) {
      tasks.push({
        taskKey: `garden:${input.gardenId}:weather:rain:${input.from}`,
        type: 'rain',
        title: { en: 'Heavy rain drainage check', zh: '暴雨排水检查' },
        description: { en: 'Check drainage around new plantings and pause routine watering until soil conditions are reviewed.', zh: '检查新栽植物周边排水，并在复核土壤前暂停常规浇水。' },
        dueDate: input.from,
        priority: 'high',
        source: 'weather',
        weatherContext,
      });
    }
    if (input.weather.windMph && input.weather.windMph >= 35) {
      tasks.push({
        taskKey: `garden:${input.gardenId}:weather:wind:${input.from}`,
        type: 'wind',
        title: { en: 'Wind support check', zh: '大风支撑检查' },
        description: { en: 'Check stakes, containers, and tall new plantings. Do not overtighten ties around stems.', zh: '检查支撑、容器和较高的新栽植物；不要把绑带勒得过紧。' },
        dueDate: input.from,
        priority: 'high',
        source: 'weather',
        weatherContext,
      });
    }
  }

  return tasks.sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.taskKey.localeCompare(b.taskKey));
}

export function summarizeWeeklyReport(input: {
  weekStart: string;
  weekEnd: string;
  tasks: Array<{ status: string; due_date: string; priority: string; title: { en?: string; zh?: string } | null; type: string }>;
  plants: GardenPlantForCare[];
}) {
  const completed = input.tasks.filter((task) => task.status === 'completed');
  const deferred = input.tasks.filter((task) => ['open', 'snoozed'].includes(task.status) && task.due_date < input.weekStart);
  const upcoming = input.tasks.filter((task) => ['open', 'snoozed'].includes(task.status) && task.due_date >= input.weekStart && task.due_date <= input.weekEnd);
  const watchPlants = input.plants.filter((plant) => ['watch', 'stressed'].includes(plant.health_status));
  return {
    ruleVersion: 'v1.1',
    weekStart: input.weekStart,
    weekEnd: input.weekEnd,
    completedCount: completed.length,
    deferredCount: deferred.length,
    upcoming: upcoming.slice(0, 10).map((task) => ({ type: task.type, priority: task.priority, dueDate: task.due_date, title: task.title })),
    watchPlants: watchPlants.map((plant) => ({ id: plant.id, plantId: plant.plant_id, commonName: plant.common_name, healthStatus: plant.health_status })),
    weatherRisk: { en: 'Use local forecasts for heat, frost, heavy rain, and wind before changing watering.', zh: '调整浇水前请先查看当地高温、霜冻、暴雨和大风预报。' },
    seasonalTip: { en: 'Prefer weekly care batching unless a plant is newly planted or weather risk is urgent.', zh: '除新栽植物或紧急天气风险外，优先采用每周批量养护。' },
  };
}

