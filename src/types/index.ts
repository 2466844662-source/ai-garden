// ===== Plant Identification (from PlantNet API) =====
export interface PlantNetSpecies {
  scientificName: string;
  commonNames: string[];
  family: {
    scientificName: string;
  };
}

export interface PlantNetImage {
  organ: string;
  url: { o: string };
}

export interface PlantNetResult {
  species: PlantNetSpecies;
  score: number;
  images: PlantNetImage[];
}

// ===== Location & Climate =====
export interface LocationData {
  zipCode: string;
  cityName: string;
  coordinates: {
    lat: number;
    lon: number;
  };
}

export interface ClimateData {
  zone: string;
  zoneLabel: string;
  avgTemp: number;
  humidity: number;
  weather: string;
}

// ===== Plant Recommendation =====
export type PlantType = 'shrub' | 'flower' | 'herb' | 'succulent' | 'grass' | 'tree';
export type WaterNeeds = 'low' | 'medium' | 'high';
export type SunNeeds = 'full' | 'partial' | 'shade';
export type MaintenanceLevel = 'low' | 'medium' | 'high';
export type PlantTolerance = 'low' | 'medium' | 'high';
export type PlantStyleTag = 'cottage' | 'modern' | 'mediterranean' | 'native' | 'wild' | 'formal';
export type LayoutRole = 'background' | 'main' | 'mid' | 'groundcover' | 'edge' | 'focal';
export type VisualScale = 'small' | 'compact' | 'medium' | 'large' | 'tree-scale';
export type PhotoPerspective = 'front' | 'left-oblique' | 'right-oblique' | 'steep-side';
export type LayoutIntent = 'diagonal-layered' | 's-curve-drift' | 'corner-anchor' | 'border-rhythm';
export type PlanPoint = { x: number; y: number };
export interface PerspectiveCalibration {
  points: PlanPoint[];
  source: 'manual' | 'ai';
  /** Point order: back-left, back-right, front-right, front-left on the same ground plane. */
  semantic?: 'back-left-back-right-front-right-front-left';
  photoPerspective?: PhotoPerspective;
}
export type PlantUseCase =
  | 'border'
  | 'container'
  | 'focal-point'
  | 'fragrance'
  | 'groundcover'
  | 'hedge'
  | 'pollinator'
  | 'privacy'
  | 'shade'
  | 'structure';

export interface SeasonalInterest {
  spring: string;
  summer: string;
  fall: string;
  winter: string;
}

export interface Plant {
  id: string;
  commonName: string;
  chineseName?: string;
  scientificName: string;
  type: PlantType;
  waterNeeds: WaterNeeds;
  sunNeeds: SunNeeds;
  climateZone: string[];
  bloomSeason: string[];
  color: string[];
  height: string;
  maintenance: MaintenanceLevel;
  companionPlants: string[];
  seasonalInterest?: SeasonalInterest;
  bestMonths?: number[];
  evergreen?: boolean;
  heatTolerance?: PlantTolerance;
  frostTolerance?: PlantTolerance;
  styleTags?: PlantStyleTag[];
  useCases?: PlantUseCase[];
  imagePromptHint?: string;
  layoutRole?: LayoutRole;
  spacingCm?: [number, number];
  matureSpreadCm?: [number, number];
  boardLabelColor?: string;
  displayNameZh?: string;
  displayNameEn?: string;
  description: string;
  careTips: string;
  imageUrl?: string;
}

export interface PlantRecommendation {
  id: string;
  plant: Plant;
  reason: string;
  matchScore: number;
}

// ===== Scene & Design Flow =====
export interface SceneAnalysis {
  spaceType: 'yard' | 'balcony' | 'patio' | 'flower-bed';
  lightLevel: SunNeeds;
  existingFeatures: string[];
  designNotes: string;
  orientation?: {
    back?: string;
    front?: string;
    left?: string;
    right?: string;
  };
  plantableAreaPolygon?: Array<{ x: number; y: number }>;
  fixedFeatures?: Array<{
    type: string;
    label?: string;
    side?: 'back' | 'front' | 'left' | 'right' | 'center';
    polygon?: Array<{ x: number; y: number }>;
  }>;
  avoidZones?: Array<{
    type: string;
    label?: string;
    polygon: Array<{ x: number; y: number }>;
  }>;
  confidence?: number;
}

export interface PreferenceAnswers {
  purpose: string;
  style: string;
  maintenance: MaintenanceLevel | 'not-sure';
  budget: 'low' | 'medium' | 'high' | 'not-sure';
  preserveExisting: 'replace' | 'keep-mature' | 'keep-marked';
  colors: string[];
  plantMood: string[];
  avoid: string[];
  extraNotes: string;
}

export interface DesignConcept {
  id: string;
  name: string;
  description: string;
  style: string;
  maintenance: string;
  waterUse: string;
  palette: string[];
  plantIds: string[];
  selected: boolean;
}

export type PreviewRating = 'love' | 'okay' | 'revise';
export type Season = 'spring' | 'summer' | 'fall' | 'winter';

export interface PreviewFeedback {
  rating: PreviewRating;
  reasons: string[];
  notes: string;
}

export interface PreviewVersion {
  id: string;
  imageUrl: string;
  prompt: string;
  feedback?: PreviewFeedback;
  sourceType?: GardenPreviewSourceType;
  credibility?: RenderCredibility;
  renderPlan?: GardenRenderPlan;
  createdAt: string;
}

export interface SeasonalPreviewVersion extends PreviewVersion {
  season: Season;
}

export interface BoardPlantPlacement {
  code: string;
  plantId: string;
  x: number;
  y: number;
  labelX: number;
  labelY: number;
  role: LayoutRole;
  spacingCm: [number, number];
  matureSpreadCm: [number, number];
  labelColor: string;
}

export interface PlantPlacement {
  code: string;
  plantId: string;
  label: string;
  x: number;
  y: number;
  labelX: number;
  labelY: number;
  layer: LayoutRole;
  quantity: number;
  spacingCm: [number, number];
  reason: string;
  matureSpreadCm?: [number, number];
  areaId?: string;
  clusterRadius?: number;
  row?: 'back' | 'middle' | 'front';
  plantingPattern?: 'single' | 'group' | 'drift' | 'edge-line';
  /** Perspective-rectified ground-plane coordinates, 0-100. Smaller groundY is farther/back. */
  groundX?: number;
  groundY?: number;
  layoutIntent?: LayoutIntent;
  photoPerspective?: PhotoPerspective;
}

export interface PlantingAdvice {
  title: string;
  description: string;
}

export interface CareScheduleItem {
  period: string;
  tasks: string[];
}

export interface GardenAnalysis {
  provider: 'local' | 'zhipu';
  configured: boolean;
  sceneSummary: string;
  designStrategy: string;
  placements: PlantPlacement[];
  plantingSteps: PlantingAdvice[];
  careSchedule: CareScheduleItem[];
  warnings: string[];
  generatedAt: string;
}

export interface GardenDesignBoard {
  placements: BoardPlantPlacement[];
  keyPoints: string[];
  tips: string[];
}

export interface GardenPreviewUserContext {
  id?: string;
  email?: string;
}

export type RenderCredibility = 'high' | 'medium' | 'low';

export interface GardenRenderPlanItem {
  code: string;
  plantId: string;
  commonName: string;
  chineseName?: string;
  scientificName: string;
  quantity: number;
  layer: LayoutRole;
  x: number;
  y: number;
  spacingCm: [number, number];
  matureSpreadCm: [number, number];
  waterNeeds: WaterNeeds;
  sunNeeds: SunNeeds;
  colors: string[];
  seasonCue?: string;
  row?: 'back' | 'middle' | 'front';
  plantingPattern?: 'single' | 'group' | 'drift' | 'edge-line';
  visualScale?: VisualScale;
  /** Radius as a percentage of the source image's shorter edge. */
  clusterRadius?: number;
  /** Perspective-rectified ground-plane coordinates, 0-100. Smaller groundY is farther/back. */
  groundX?: number;
  groundY?: number;
  layoutIntent?: LayoutIntent;
  photoPerspective?: PhotoPerspective;
}

export interface GardenRenderPlan {
  items: GardenRenderPlanItem[];
  allowedPlantIds: string[];
  maskRequired: boolean;
  constraints: string[];
  perspective?: {
    photoPerspective: PhotoPerspective;
    layoutIntent: LayoutIntent;
    nearEdge: [PlanPoint, PlanPoint];
    farEdge: [PlanPoint, PlanPoint];
  };
}

export interface GardenPreviewRequest {
  user?: GardenPreviewUserContext | null;
  photoPreview?: string | null;
  maskImage?: string | null;
  confirmedPlacements?: PlantPlacement[] | null;
  perspectiveCalibration?: PerspectiveCalibration | null;
  location: LocationData | null;
  climateData: ClimateData | null;
  sceneAnalysis: SceneAnalysis | null;
  preferences: PreferenceAnswers | null;
  selectedConcept: DesignConcept | null;
  identifiedPlants: IdentifiedPlant[];
  recommendations: PlantRecommendation[];
  gardenAnalysis?: GardenAnalysis | null;
  feedback?: PreviewFeedback | null;
  season?: Season;
}

export interface GardenAnalysisRequest {
  photoPreview?: string | null;
  location: LocationData | null;
  climateData: ClimateData | null;
  sceneAnalysis: SceneAnalysis | null;
  preferences: PreferenceAnswers | null;
  selectedConcept: DesignConcept | null;
  identifiedPlants: IdentifiedPlant[];
  recommendations: PlantRecommendation[];
}

export interface GardenAnalysisResponse {
  analysis: GardenAnalysis;
  configured: boolean;
  error?: string;
}

export type GardenPreviewSourceType = 'image-edit' | 'text-to-image' | 'placeholder';

export interface GardenPreviewResponse {
  imageBase64: string | null;
  prompt: string;
  configured: boolean;
  sourceType: GardenPreviewSourceType;
  credibility: RenderCredibility;
  renderPlan: GardenRenderPlan;
  error?: string;
}

// ===== Color Palette =====
export interface ColorPalette {
  name: string;
  colors: string[];
  description: string;
}

// ===== Zustand Store Type =====
export interface IdentifiedPlant {
  id: string;
  commonName: string;
  scientificName: string;
  score: number;
  imageUrl?: string;
  selected: boolean;
}

export interface GardenStore {
  // State
  photo: string | null;
  photoPreview: string | null;
  location: LocationData | null;
  climateData: ClimateData | null;
  sceneAnalysis: SceneAnalysis | null;
  preferences: PreferenceAnswers | null;
  identifiedPlants: IdentifiedPlant[];
  recommendations: PlantRecommendation[];
  designConcepts: DesignConcept[];
  selectedConcept: DesignConcept | null;
  previewImage: string | null;
  plantingMask: string | null;
  perspectiveCalibration: PerspectiveCalibration | null;
  confirmedPlacements: PlantPlacement[];
  previewVersions: PreviewVersion[];
  seasonalPreviewVersions: SeasonalPreviewVersion[];
  selectedSeason: Season;
  previewFeedback: PreviewFeedback | null;
  gardenAnalysis: GardenAnalysis | null;
  gardenInstalledAt: string | null;
  currentStep: number;

  // Actions
  setPhoto: (photo: string | null) => void;
  setPhotoPreview: (preview: string | null) => void;
  setLocation: (location: LocationData | null) => void;
  setClimateData: (data: ClimateData | null) => void;
  setSceneAnalysis: (analysis: SceneAnalysis | null) => void;
  setPreferences: (preferences: PreferenceAnswers | null) => void;
  setIdentifiedPlants: (plants: IdentifiedPlant[]) => void;
  togglePlantSelection: (plantId: string) => void;
  setRecommendations: (recs: PlantRecommendation[]) => void;
  setDesignConcepts: (concepts: DesignConcept[]) => void;
  setSelectedConcept: (concept: DesignConcept | null) => void;
  setPreviewImage: (image: string | null) => void;
  setPlantingMask: (mask: string | null) => void;
  setPerspectiveCalibration: (calibration: PerspectiveCalibration | null) => void;
  setConfirmedPlacements: (placements: PlantPlacement[]) => void;
  setPreviewVersions: (versions: PreviewVersion[]) => void;
  addPreviewVersion: (version: PreviewVersion) => void;
  setSeasonalPreviewVersions: (versions: SeasonalPreviewVersion[]) => void;
  addSeasonalPreviewVersion: (version: SeasonalPreviewVersion) => void;
  setSelectedSeason: (season: Season) => void;
  setPreviewFeedback: (feedback: PreviewFeedback | null) => void;
  setGardenAnalysis: (analysis: GardenAnalysis | null) => void;
  setGardenInstalledAt: (installedAt: string | null) => void;
  setCurrentStep: (step: number) => void;
  reset: () => void;
}
