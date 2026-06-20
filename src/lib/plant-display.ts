import type { Plant } from '@/types';

const plantCopyZh: Record<string, { description: string; careTips: string }> = {
  ceanothus: {
    description: '耐旱常绿灌木，春夏开蓝紫色花序，适合节水型加州庭院做背景层或绿篱。',
    careTips: '定植后深浇但减少频率；花后轻剪，避免夏季频繁浇水，排水要好。',
  },
  escalonia: {
    description: '常绿灌木，叶片有光泽，夏季开粉、红或白色花，适合海边庭院和绿篱。',
    careTips: '耐海风，冬末修剪塑形；保持土壤排水良好，建立期规律浇水。',
  },
  callistemon: {
    description: '红色瓶刷状花非常醒目，能吸引蜂鸟，成活后耐旱，适合做视觉焦点。',
    careTips: '花后修剪保持株形；可耐贫瘠土和短暂积水，幼苗期注意深浇。',
  },
  lavender: {
    description: '经典地中海植物，银绿色叶片和紫色花穗有香气，适合边界和低维护花境。',
    careTips: '需要全日照和极好排水；花后修剪，避免积水，秋季可轻度回剪。',
  },
  california_poppy: {
    description: '加州州花，橙黄色花醒目，适合自然化播种和低水花境。',
    careTips: '秋季或早春直播；避免过度浇水，及时去残花可延长花期。',
  },
  echinacea: {
    description: '紫锥菊花形稳定，夏秋开花，吸引蝴蝶和鸟类，适合自然风花境。',
    careTips: '每 3-4 年分株；冬季可保留种头供鸟取食，春季再回剪。',
  },
  cosmos: {
    description: '波斯菊轻盈自然，花期长，适合填充中层花境和切花区域。',
    careTips: '定期去残花；耐贫瘠土，容易自播，避免肥水过多导致倒伏。',
  },
  agapanthus: {
    description: '百子莲有球形花序和挺拔花茎，在温和气候中表现稳定，适合成组种植。',
    careTips: '每 4-5 年分株；剪除残花梗，建立期保持适度水分。',
  },
  rosemary: {
    description: '迷迭香是芳香常绿草本，可食用也可观赏，适合地中海风格边界。',
    careTips: '定期修剪防止木质化；必须排水好，霜冻地区注意保护。',
  },
  sage: {
    description: '鼠尾草叶片灰绿柔软，紫色花序吸引蜂蝶，适合低水花境。',
    careTips: '花后修剪；每 3-4 年更新植株，避免长期潮湿。',
  },
  thyme: {
    description: '百里香低矮芳香，可作地被或石缝边缘，适合节水型庭院。',
    careTips: '花后修剪保持紧凑；每 3-4 年更新，确保排水通畅。',
  },
  oregano: {
    description: '牛至有蔓延习性和小花，既可食用也能吸引传粉昆虫。',
    careTips: '花后回剪；每 3 年分株，耐贫瘠土但怕积水。',
  },
  aloe: {
    description: '芦荟叶片厚实，造型清晰，适合干旱区域、花盆和岩石花园。',
    careTips: '少量浇水；避免霜冻，及时清理侧芽可繁殖。',
  },
  agave: {
    description: '龙舌兰具有强烈建筑感，耐旱，适合做庭院焦点或现代风格种植。',
    careTips: '清理老叶时注意尖刺；排水要好，花后母株会逐渐衰退。',
  },
  sedum: {
    description: '景天适合地被、边缘和岩石花园，星形小花能带来季节色彩。',
    careTips: '植株拥挤时分株；花后回剪，成活后非常耐旱。',
  },
  echeveria: {
    description: '莲花掌呈莲座状，叶色丰富，适合容器、边缘和小尺度景观。',
    careTips: '从土面浇水避免烂心；清理枯叶，霜冻天气需保护。',
  },
  fountain_grass: {
    description: '狼尾草株形柔软，穗状花序有动态感，适合边界和自然风花境。',
    careTips: '冬末回剪；每 3-4 年分株，注意部分地区可能自播。',
  },
  blue_fescue: {
    description: '蓝羊茅低矮成丛，蓝灰色叶片适合现代边缘、岩石花园和重复种植。',
    careTips: '每 2-3 年分株；春季清理枯叶，避免长期湿土。',
  },
  carex: {
    description: '加州苔草质感柔和，适合半阴区域、雨水花园和自然化边界。',
    careTips: '冬末轻剪；春季分株，可适应较黏重土壤。',
  },
  olive: {
    description: '橄榄树有银灰色叶片和地中海气质，适合作为庭院结构树或焦点。',
    careTips: '冬末修剪；成活后非常耐旱，可选择少果或无果品种。',
  },
  crepe_myrtle: {
    description: '紫薇夏季花期长，树皮和秋色也有观赏价值，适合小庭院乔木层。',
    careTips: '冬末修剪；第一个生长季规律浇水，保持通风减少白粉病。',
  },
  jacaranda: {
    description: '蓝花楹有蕨状叶和蓝紫色花，盛花期景观效果强，适合作开阔空间焦点。',
    careTips: '选择避风位置；幼树期修剪建立主干，花后及时清理落花。',
  },
};

const typeFallbackZh: Record<Plant['type'], { description: string; careTips: string }> = {
  shrub: {
    description: '适合作为花园结构层的灌木，可用于背景、边界或遮挡。',
    careTips: '定植初期深浇促根，成活后按需修剪并保持覆盖物。',
  },
  flower: {
    description: '用于增加季节花色和传粉昆虫价值，适合成片重复种植。',
    careTips: '花后去残花，保持适度水分，按成熟冠幅预留空间。',
  },
  herb: {
    description: '芳香草本兼具观赏和实用价值，适合边界、容器或近路径位置。',
    careTips: '保持排水良好，定期轻剪促进分枝，避免长期积水。',
  },
  succulent: {
    description: '多肉植物耐旱、形态清晰，适合低水景观和岩石花园。',
    careTips: '少浇水、重排水，避免霜冻和叶心积水。',
  },
  grass: {
    description: '观赏草能提供线性质感和动态，适合边缘、过渡层和自然风格。',
    careTips: '冬末或早春回剪，几年后分株更新，避免过密。',
  },
  tree: {
    description: '小乔木适合提供高度、遮阴和视觉焦点，是花园骨架层。',
    careTips: '定植期立支撑并深浇，冬末修剪建立健康树形。',
  },
};

export function getPlantDisplayCopy(plant: Plant, lang: string) {
  if (lang !== 'zh') {
    return {
      name: plant.commonName,
      secondaryName: plant.chineseName,
      description: plant.description,
      careTips: plant.careTips,
    };
  }

  const copy = plantCopyZh[plant.id] || typeFallbackZh[plant.type];
  return {
    name: plant.chineseName || plant.commonName,
    secondaryName: plant.commonName,
    description: copy.description,
    careTips: copy.careTips,
  };
}

export function getPlantRecommendationReason(plant: Plant, fallbackReason: string, lang: string) {
  if (lang !== 'zh') return fallbackReason;

  const waterLabel = plant.waterNeeds === 'low' ? '耐旱' : plant.waterNeeds === 'medium' ? '中等需水' : '较高需水';
  const sunLabel = plant.sunNeeds === 'full' ? '适合全日照' : plant.sunNeeds === 'partial' ? '适合半日照' : '适合阴处';
  const typeLabel: Record<Plant['type'], string> = {
    shrub: '结构灌木',
    flower: '季节花卉',
    herb: '芳香草本',
    succulent: '多肉植物',
    grass: '观赏草',
    tree: '小乔木',
  };

  return `${waterLabel}的${typeLabel[plant.type]}，${sunLabel}，适合放在${plant.layoutRole === 'edge' || plant.layoutRole === 'groundcover' ? '边缘或前景' : plant.layoutRole === 'background' ? '背景层' : '主要种植区'}。`;
}

export function formatPlantSpacing(spacingCm?: [number, number], lang = 'en') {
  if (!spacingCm) return null;
  const [min, max] = spacingCm;
  return lang === 'zh' ? `建议间距 ${min}-${max} 厘米` : `Spacing ${min}-${max} cm`;
}
