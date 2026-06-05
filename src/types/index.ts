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
  identifiedPlants: IdentifiedPlant[];
  recommendations: PlantRecommendation[];
  previewImage: string | null;
  currentStep: number;

  // Actions
  setPhoto: (photo: string | null) => void;
  setPhotoPreview: (preview: string | null) => void;
  setLocation: (location: LocationData) => void;
  setClimateData: (data: ClimateData) => void;
  setIdentifiedPlants: (plants: IdentifiedPlant[]) => void;
  togglePlantSelection: (plantId: string) => void;
  setRecommendations: (recs: PlantRecommendation[]) => void;
  setPreviewImage: (image: string | null) => void;
  setCurrentStep: (step: number) => void;
  reset: () => void;
}
