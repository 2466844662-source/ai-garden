'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  GardenStore,
  LocationData,
  ClimateData,
  IdentifiedPlant,
  PlantRecommendation,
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
  identifiedPlants: [] as IdentifiedPlant[],
  recommendations: [] as PlantRecommendation[],
  previewImage: null as string | null,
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
      setIdentifiedPlants: (identifiedPlants) => set({ identifiedPlants }),

      togglePlantSelection: (plantId) =>
        set((state) => ({
          identifiedPlants: state.identifiedPlants.map((p) =>
            p.id === plantId ? { ...p, selected: !p.selected } : p
          ),
        })),

      setRecommendations: (recommendations) => set({ recommendations }),
      setPreviewImage: (previewImage) => set({ previewImage }),
      setCurrentStep: (currentStep) => set({ currentStep }),
      setUser: (user) => set({ user }),
      reset: () => set(initialState),
    }),
    {
      name: 'garden-ai-storage',
    }
  )
);
