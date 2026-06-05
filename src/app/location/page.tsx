'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Header from '@/components/Header';
import LoadingSpinner from '@/components/LoadingSpinner';
import { useGardenStore } from '@/store/useGardenStore';
import { getLocationByZip, getWeather } from '@/lib/weather';
import { useT } from '@/lib/i18n';
import type { ClimateData, LocationData } from '@/types';

export default function LocationPage() {
  const router = useRouter();
  const { photo, location, climateData, setLocation, setClimateData, setCurrentStep } = useGardenStore();
  const [zipCode, setZipCode] = useState(location?.zipCode || '');
  const [isDetecting, setIsDetecting] = useState(false);
  const [isLoadingWeather, setIsLoadingWeather] = useState(false);
  const [error, setError] = useState('');
  const [showClimate, setShowClimate] = useState(false);
  const t = useT();

  useEffect(() => { setCurrentStep(3); if (!photo) router.push('/upload'); }, [photo, router, setCurrentStep]);
  useEffect(() => { if (location && climateData) setShowClimate(true); }, [location, climateData]);

  const handleDetectLocation = () => {
    setIsDetecting(true); setError('');
    if (!navigator.geolocation) { setError(t.location.geoNotSupported); setIsDetecting(false); return; }
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const locData: LocationData = { zipCode: 'Detected', cityName: 'Your Location', coordinates: { lat: position.coords.latitude, lon: position.coords.longitude } };
        setLocation(locData); setIsDetecting(false);
        await fetchWeather(locData.coordinates.lat, locData.coordinates.lon);
      },
      () => { setError(t.location.geoError); setIsDetecting(false); },
      { timeout: 10000 }
    );
  };

  const handleZipSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!zipCode.trim()) return;
    setIsLoadingWeather(true); setError('');
    try {
      const locData = await getLocationByZip(zipCode.trim());
      if (locData) { setLocation(locData); await fetchWeather(locData.coordinates.lat, locData.coordinates.lon); }
    } catch { setError(t.location.invalidZip); }
    finally { setIsLoadingWeather(false); }
  };

  const fetchWeather = async (lat: number, lon: number) => {
    try { const weatherData = await getWeather(lat, lon); setClimateData(weatherData); setShowClimate(true); }
    catch { setError(t.location.weatherError); }
  };

  const handleContinue = () => router.push('/recognition');

  return (
    <>
      <Header />
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8 animate-fade-in">
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">{t.location.title}</h1>
          <p className="mt-2 text-gray-500">{t.location.subtitle}</p>
        </div>
        <div className="mb-8">
          <button onClick={handleDetectLocation} disabled={isDetecting}
            className="w-full flex items-center justify-center gap-3 px-6 py-4 bg-white border-2 border-garden-200 text-garden-700 font-semibold rounded-xl hover:bg-garden-50 transition-colors disabled:opacity-50">
            {isDetecting ? (
              <><div className="w-5 h-5 border-2 border-garden-600 border-t-transparent rounded-full animate-spin" />{t.location.detecting}</>
            ) : (
              <><svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="10" r="3" /><path d="M12 21.7C17.3 17 20 13 20 10a8 8 0 1 0-16 0c0 3 2.7 7 8 11.7z" /></svg>{t.location.detectLocation}</>
            )}
          </button>
        </div>
        <div className="flex items-center gap-4 mb-8">
          <div className="flex-1 h-px bg-gray-200" /><span className="text-sm text-gray-400">{t.location.orEnterZip}</span><div className="flex-1 h-px bg-gray-200" />
        </div>
        <form onSubmit={handleZipSubmit} className="mb-8">
          <div className="flex gap-3">
            <input type="text" value={zipCode} onChange={(e) => setZipCode(e.target.value)}
              placeholder={t.location.zipPlaceholder}
              className="flex-1 h-14 px-4 border border-gray-300 rounded-xl text-lg focus:border-garden-500 focus:ring-2 focus:ring-garden-100 outline-none transition-all" maxLength={5} />
            <button type="submit" disabled={isLoadingWeather || !zipCode.trim()}
              className="px-6 py-3 bg-garden-600 text-white font-semibold rounded-xl hover:bg-garden-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed">
              {isLoadingWeather ? t.common.loading : t.common.submit}
            </button>
          </div>
          {error && <p className="mt-2 text-sm text-red-500">{error}</p>}
        </form>
        {isLoadingWeather && <LoadingSpinner message={t.location.gettingClimate} />}
        {showClimate && climateData && !isLoadingWeather && (
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 animate-slide-up">
            <h3 className="font-semibold text-gray-900 mb-4">{t.location.climateInfo}</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-garden-50 rounded-xl p-4">
                <p className="text-xs text-garden-600 font-medium uppercase tracking-wider">{t.location.climateZone}</p>
                <p className="text-lg font-bold text-garden-800 mt-1">{climateData.zoneLabel}</p>
                <p className="text-xs text-garden-500">{climateData.zone}</p>
              </div>
              <div className="bg-blue-50 rounded-xl p-4">
                <p className="text-xs text-blue-600 font-medium uppercase tracking-wider">{t.location.temperature}</p>
                <p className="text-lg font-bold text-blue-800 mt-1">{Math.round(climateData.avgTemp)}°F</p>
                <p className="text-xs text-blue-500">{t.location.currentAvg}</p>
              </div>
              <div className="bg-amber-50 rounded-xl p-4">
                <p className="text-xs text-amber-600 font-medium uppercase tracking-wider">{t.location.humidity}</p>
                <p className="text-lg font-bold text-amber-800 mt-1">{climateData.humidity}%</p>
                <p className="text-xs text-amber-500">{t.location.currentLevel}</p>
              </div>
              <div className="bg-purple-50 rounded-xl p-4">
                <p className="text-xs text-purple-600 font-medium uppercase tracking-wider">{t.location.weather}</p>
                <p className="text-lg font-bold text-purple-800 mt-1">{climateData.weather}</p>
                <p className="text-xs text-purple-500">{t.location.currentConditions}</p>
              </div>
            </div>
          </div>
        )}
        <div className="flex items-center justify-between mt-8">
          <Link href="/upload" className="inline-flex items-center gap-2 text-gray-500 hover:text-gray-700 transition-colors">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
            {t.common.back}
          </Link>
          <button onClick={handleContinue} disabled={!showClimate}
            className="inline-flex items-center gap-2 px-6 py-3 bg-garden-600 text-white font-semibold rounded-xl hover:bg-garden-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed">
            {t.common.continue}
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
          </button>
        </div>
      </main>
    </>
  );
}
