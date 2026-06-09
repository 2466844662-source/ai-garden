'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  GardenStore,
  LocationData,
  ClimateData,
  SceneAnalysis,
  PreferenceAnswers,
  DesignConcept,
  IdentifiedPlant,
  PlantRecommendation,
  PreviewVersion,
  PreviewFeedback,
  SeasonalPreviewVersion,
  Season,
  GardenAnalysis,
} from '@/types';

interface UserInfo {
  id: string;
  email: string | undefined;
}

interface AppStore extends GardenStore {
  // Auth state
  user: UserInfo | null;
  setUser: (user: UserInfo | null) => void;
}

const initialState = {
  photo: null as string | null,
  photoPreview: null as string | null,
  location: null as LocationData | null,
  climateData: null as ClimateData | null,
  sceneAnalysis: null as SceneAnalysis | null,
  preferences: null as PreferenceAnswers | null,
  identifiedPlants: [] as IdentifiedPlant[],
  recommendations: [] as PlantRecommendation[],
  designConcepts: [] as DesignConcept[],
  selectedConcept: null as DesignConcept | null,
  previewImage: null as string | null,
  previewVersions: [] as PreviewVersion[],
  seasonalPreviewVersions: [] as SeasonalPreviewVersion[],
  selectedSeason: 'spring' as Season,
  previewFeedback: null as PreviewFeedback | null,
  gardenAnalysis: null as GardenAnalysis | null,
  currentStep: 1,
  user: null as UserInfo | null,
};

export const useGardenStore = create<AppStore>()(
  persist(
    (set) => ({
      ...initialState,

      setPhoto: (photo) => set({ photo }),
      setPhotoPreview: (photoPreview) => set({ photoPreview }),
      setLocation: (location) => set({ location }),
      setClimateData: (climateData) => set({ climateData }),
      setSceneAnalysis: (sceneAnalysis) => set({ sceneAnalysis }),
      setPreferences: (preferences) => set({ preferences }),
      setIdentifiedPlants: (identifiedPlants) => set({ identifiedPlants }),

      togglePlantSelection: (plantId) =>
        set((state) => ({
          identifiedPlants: state.identifiedPlants.map((p) =>
            p.id === plantId ? { ...p, selected: !p.selected } : p
          ),
        })),

      setRecommendations: (recommendations) => set({ recommendations }),
      setDesignConcepts: (designConcepts) => set({ designConcepts }),
      setSelectedConcept: (selectedConcept) => set({ selectedConcept }),
      setPreviewImage: (previewImage) => set({ previewImage }),
      setPreviewVersions: (previewVersions) => set({ previewVersions }),
      addPreviewVersion: (version) =>
        set((state) => ({
          previewVersions: [version, ...state.previewVersions],
          previewImage: version.imageUrl,
        })),
      setSeasonalPreviewVersions: (seasonalPreviewVersions) => set({ seasonalPreviewVersions }),
      addSeasonalPreviewVersion: (version) =>
        set((state) => ({
          seasonalPreviewVersions: [
            version,
            ...state.seasonalPreviewVersions.filter((item) => item.season !== version.season),
          ],
        })),
      setSelectedSeason: (selectedSeason) => set({ selectedSeason }),
      setPreviewFeedback: (previewFeedback) => set({ previewFeedback }),
      setGardenAnalysis: (gardenAnalysis) => set({ gardenAnalysis }),
      setCurrentStep: (currentStep) => set({ currentStep }),
      setUser: (user) => set({ user }),
      reset: () => set(initialState),
    }),
    {
      name: 'garden-ai-storage',
    }
  )
);
