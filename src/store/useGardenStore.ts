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
  PlantPlacement,
  PerspectiveCalibration,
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
  plantingMask: null as string | null,
  perspectiveCalibration: null as PerspectiveCalibration | null,
  confirmedPlacements: [] as PlantPlacement[],
  previewVersions: [] as PreviewVersion[],
  seasonalPreviewVersions: [] as SeasonalPreviewVersion[],
  selectedSeason: 'spring' as Season,
  previewFeedback: null as PreviewFeedback | null,
  gardenAnalysis: null as GardenAnalysis | null,
  gardenInstalledAt: null as string | null,
  currentStep: 1,
  user: null as UserInfo | null,
};

const MAX_PERSISTED_IMAGE_BYTES = 900_000;

function canPersistImage(value: string | null) {
  if (!value) return true;
  if (!value.startsWith('data:image')) return true;
  return value.length <= MAX_PERSISTED_IMAGE_BYTES;
}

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
      setPlantingMask: (plantingMask) => set({ plantingMask }),
      setPerspectiveCalibration: (perspectiveCalibration) => set({ perspectiveCalibration }),
      setConfirmedPlacements: (confirmedPlacements) => set({ confirmedPlacements }),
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
      setGardenInstalledAt: (gardenInstalledAt) => set({ gardenInstalledAt }),
      setCurrentStep: (currentStep) => set({ currentStep }),
      setUser: (user) => set({ user }),
      reset: () => set(initialState),
    }),
    {
      name: 'garden-ai-draft-v1',
      partialize: (state) => ({
        location: state.location,
        climateData: state.climateData,
        sceneAnalysis: state.sceneAnalysis,
        photoPreview: canPersistImage(state.photoPreview) ? state.photoPreview : null,
        preferences: state.preferences,
        identifiedPlants: state.identifiedPlants,
        recommendations: state.recommendations,
        designConcepts: state.designConcepts,
        selectedConcept: state.selectedConcept,
        previewImage: canPersistImage(state.previewImage) ? state.previewImage : null,
        plantingMask: canPersistImage(state.plantingMask) ? state.plantingMask : null,
        perspectiveCalibration: state.perspectiveCalibration,
        confirmedPlacements: state.confirmedPlacements,
        previewVersions: state.previewVersions.filter((version) => canPersistImage(version.imageUrl)),
        seasonalPreviewVersions: state.seasonalPreviewVersions.filter((version) => canPersistImage(version.imageUrl)),
        selectedSeason: state.selectedSeason,
        previewFeedback: state.previewFeedback,
        gardenAnalysis: state.gardenAnalysis,
        gardenInstalledAt: state.gardenInstalledAt,
        currentStep: state.currentStep,
        user: state.user,
      }),
    }
  )
);
