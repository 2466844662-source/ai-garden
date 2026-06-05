import type { IdentifiedPlant } from '@/types';

const PLANTNET_API_URL = 'https://my-api.plantnet.org/v2/identify/all';
const API_KEY = process.env.NEXT_PUBLIC_PLANTNET_API_KEY;

export type PlantNetStatus = 'idle' | 'loading' | 'success' | 'error';

export interface PlantNetResponse {
  results: Array<{
    species: {
      scientificName: string;
      commonNames: string[];
      family: { scientificName: string };
    };
    score: number;
    images: Array<{ organ: string; url: { o: string } }>;
  }>;
}

export async function identifyPlant(
  imageFile: File
): Promise<IdentifiedPlant[]> {
  if (!API_KEY || API_KEY === 'your_plantnet_api_key_here') {
    // Use mock data for development
    return getMockIdentifications();
  }

  try {
    const formData = new FormData();
    formData.append('images', imageFile);
    formData.append('organs', 'leaf');
    formData.append('api-key', API_KEY);

    const response = await fetch(PLANTNET_API_URL, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`PlantNet API error: ${response.status}`);
    }

    const data: PlantNetResponse = await response.json();

    if (!data.results || data.results.length === 0) {
      return [];
    }

    return data.results
      .filter((result) => result.score >= 0.3)
      .sort((a, b) => b.score - a.score)
      .map((result, index) => ({
        id: `plant-${index}`,
        commonName:
          result.species.commonNames?.[0] || result.species.scientificName,
        scientificName: result.species.scientificName,
        score: result.score,
        imageUrl: result.images?.[0]?.url?.o,
        selected: index === 0,
      }));
  } catch (error) {
    console.error('PlantNet API error:', error);
    // Return mock data on API failure
    return getMockIdentifications();
  }
}

function getMockIdentifications(): IdentifiedPlant[] {
  return [
    {
      id: 'mock-1',
      commonName: 'Rose',
      scientificName: 'Rosa chinensis',
      score: 0.92,
      imageUrl: undefined,
      selected: true,
    },
    {
      id: 'mock-2',
      commonName: 'Lavender',
      scientificName: 'Lavandula angustifolia',
      score: 0.78,
      imageUrl: undefined,
      selected: true,
    },
    {
      id: 'mock-3',
      commonName: 'California Poppy',
      scientificName: 'Eschscholzia californica',
      score: 0.65,
      imageUrl: undefined,
      selected: false,
    },
    {
      id: 'mock-4',
      commonName: 'Rosemary',
      scientificName: 'Salvia rosmarinus',
      score: 0.52,
      imageUrl: undefined,
      selected: false,
    },
  ];
}
