import type { LocationData, ClimateData } from '@/types';

const GEO_API_URL = 'https://api.openweathermap.org/geo/1.0/zip';
const WEATHER_API_URL = 'https://api.openweathermap.org/data/2.5/weather';
const API_KEY = process.env.NEXT_PUBLIC_OPENWEATHER_API_KEY;

export type WeatherStatus = 'idle' | 'loading' | 'success' | 'error';

export async function getLocationByZip(
  zipCode: string
): Promise<LocationData | null> {
  if (!API_KEY || API_KEY === 'your_openweather_api_key_here') {
    // Mock data for development
    return {
      zipCode,
      cityName: 'Beverly Hills',
      coordinates: { lat: 34.07, lon: -118.4 },
    };
  }

  try {
    const url = `${GEO_API_URL}?zip=${zipCode},US&appid=${API_KEY}`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error('Invalid ZIP code');
    }

    const data = await response.json();

    return {
      zipCode: data.zip || zipCode,
      cityName: data.name,
      coordinates: { lat: data.lat, lon: data.lon },
    };
  } catch (error) {
    console.error('Geocoding error:', error);
    throw error;
  }
}

export async function getWeather(
  lat: number,
  lon: number
): Promise<ClimateData> {
  if (!API_KEY || API_KEY === 'your_openweather_api_key_here') {
    // Mock data for development
    return {
      zone: 'Zone 10',
      zoneLabel: 'Mediterranean',
      avgTemp: 72,
      humidity: 55,
      weather: 'Clear',
    };
  }

  try {
    const url = `${WEATHER_API_URL}?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=imperial`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error('Weather fetch failed');
    }

    const data = await response.json();

    return {
      zone: estimateZone(data.main.temp),
      zoneLabel: getZoneLabel(estimateZone(data.main.temp)),
      avgTemp: data.main.temp,
      humidity: data.main.humidity,
      weather: data.weather[0].main,
    };
  } catch (error) {
    console.error('Weather API error:', error);
    throw error;
  }
}

function estimateZone(tempF: number): string {
  if (tempF > 80) return 'Zone 11';
  if (tempF > 75) return 'Zone 10';
  if (tempF > 65) return 'Zone 9';
  if (tempF > 55) return 'Zone 8';
  return 'Zone 7';
}

function getZoneLabel(zone: string): string {
  const labels: Record<string, string> = {
    'Zone 7': 'Cool Coastal',
    'Zone 8': 'Coastal',
    'Zone 9': 'Mediterranean',
    'Zone 10': 'Warm Mediterranean',
    'Zone 11': 'Desert / Hot Inland',
  };
  return labels[zone] || 'Mediterranean';
}
