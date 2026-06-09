'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Header from '@/components/Header';
import { ActionBar, IconGlyph, PageIntro } from '@/components/EditorialUI';
import LoadingSpinner from '@/components/LoadingSpinner';
import { AILensOverlay } from '@/components/GardenStudioVisuals';
import { useGardenStore } from '@/store/useGardenStore';
import { getLocationByZip, getWeather } from '@/lib/weather';
import { useT } from '@/lib/i18n';
import type { ClimateData, LocationData } from '@/types';

export default function LocationPage() {
  const router = useRouter();
  const {
    photo,
    photoPreview,
    location,
    climateData,
    setLocation,
    setClimateData,
    setPreferences,
    setRecommendations,
    setDesignConcepts,
    setSelectedConcept,
    setPreviewImage,
    setPreviewVersions,
    setSeasonalPreviewVersions,
    setSelectedSeason,
    setPreviewFeedback,
    setCurrentStep,
  } = useGardenStore();
  const [zipCode, setZipCode] = useState(location?.zipCode || '');
  const [isDetecting, setIsDetecting] = useState(false);
  const [isLoadingWeather, setIsLoadingWeather] = useState(false);
  const [error, setError] = useState('');
  const [showClimate, setShowClimate] = useState(false);
  const t = useT();

  useEffect(() => { setCurrentStep(4); if (!photo) router.push('/upload'); }, [photo, router, setCurrentStep]);
  useEffect(() => { if (location && climateData) setShowClimate(true); }, [location, climateData]);

  const handleDetectLocation = () => {
    setIsDetecting(true); setError('');
    if (!navigator.geolocation) { setError(t.location.geoNotSupported); setIsDetecting(false); return; }
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const locData: LocationData = { zipCode: 'Detected', cityName: 'Your Location', coordinates: { lat: position.coords.latitude, lon: position.coords.longitude } };
        setLocation(locData);
        setPreferences(null);
        setRecommendations([]);
        setDesignConcepts([]);
        setSelectedConcept(null);
        setPreviewImage(null);
        setPreviewVersions([]);
        setSeasonalPreviewVersions([]);
        setSelectedSeason('spring');
        setPreviewFeedback(null);
        setIsDetecting(false);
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
      if (locData) {
        setLocation(locData);
        setPreferences(null);
        setRecommendations([]);
        setDesignConcepts([]);
        setSelectedConcept(null);
        setPreviewImage(null);
        setPreviewVersions([]);
        setSeasonalPreviewVersions([]);
        setSelectedSeason('spring');
        setPreviewFeedback(null);
        await fetchWeather(locData.coordinates.lat, locData.coordinates.lon);
      }
    } catch { setError(t.location.invalidZip); }
    finally { setIsLoadingWeather(false); }
  };

  const fetchWeather = async (lat: number, lon: number) => {
    try { const weatherData = await getWeather(lat, lon); setClimateData(weatherData); setShowClimate(true); }
    catch { setError(t.location.weatherError); }
  };

  const handleContinue = () => router.push('/preferences');

  return (
    <>
      <Header />
      <main className="page-shell animate-fade-in">
        <div className="flow-container">
        <PageIntro eyebrow="Step 3" title={t.location.title} copy={t.location.subtitle} />
        <div className="mb-6">
          <AILensOverlay image={photoPreview || photo} label={t.location.climatePreview} />
        </div>
        <div className="editorial-card mb-6 p-4">
          <button onClick={handleDetectLocation} disabled={isDetecting}
            className="btn-secondary w-full justify-center py-4">
            {isDetecting ? (
              <><div className="w-5 h-5 border-2 border-garden-600 border-t-transparent rounded-full animate-spin" />{t.location.detecting}</>
            ) : (
              <><IconGlyph name="location" />{t.location.detectLocation}</>
            )}
          </button>
        </div>
        <div className="mb-6 flex items-center gap-4">
          <div className="h-px flex-1 bg-app-border/20" /><span className="text-sm font-medium text-app-muted">{t.location.orEnterZip}</span><div className="h-px flex-1 bg-app-border/20" />
        </div>
        <form onSubmit={handleZipSubmit} className="editorial-card mb-6 space-y-3 p-4">
          <label htmlFor="zipCode" className="block text-sm font-semibold text-app-text">{t.location.zipPlaceholder}</label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input id="zipCode" type="text" inputMode="numeric" value={zipCode} onChange={(e) => setZipCode(e.target.value)}
              placeholder={t.location.zipPlaceholder}
              className="input-field flex-1" maxLength={5} />
            <button type="submit" disabled={isLoadingWeather || !zipCode.trim()}
              className="btn-primary sm:min-w-32">
              {isLoadingWeather ? t.common.loading : t.common.submit}
            </button>
          </div>
          {error && <p className="status-error" role="alert">{error}</p>}
        </form>
        {isLoadingWeather && <LoadingSpinner message={t.location.gettingClimate} />}
        {showClimate && climateData && !isLoadingWeather && (
          <div className="editorial-card animate-slide-up p-5 sm:p-6">
            <h3 className="mb-4 font-semibold text-app-text">{t.location.climateInfo}</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="stat-card">
                <p className="text-xs font-semibold uppercase text-app-primary">{t.location.climateZone}</p>
                <p className="mt-1 text-lg font-bold text-app-text">{climateData.zoneLabel}</p>
                <p className="text-xs text-app-muted">{climateData.zone}</p>
              </div>
              <div className="stat-card">
                <p className="text-xs font-semibold uppercase text-app-primary">{t.location.temperature}</p>
                <p className="mt-1 text-lg font-bold text-app-text">{Math.round(climateData.avgTemp)}°F</p>
                <p className="text-xs text-app-muted">{t.location.currentAvg}</p>
              </div>
              <div className="stat-card">
                <p className="text-xs font-semibold uppercase text-app-primary">{t.location.humidity}</p>
                <p className="mt-1 text-lg font-bold text-app-text">{climateData.humidity}%</p>
                <p className="text-xs text-app-muted">{t.location.currentLevel}</p>
              </div>
              <div className="stat-card">
                <p className="text-xs font-semibold uppercase text-app-primary">{t.location.weather}</p>
                <p className="mt-1 text-lg font-bold text-app-text">{climateData.weather}</p>
                <p className="text-xs text-app-muted">{t.location.currentConditions}</p>
              </div>
            </div>
          </div>
        )}
        <ActionBar>
          <Link href="/recognition" className="btn-ghost">
            <IconGlyph name="arrow-left" />
            {t.common.back}
          </Link>
          <button onClick={handleContinue} disabled={!showClimate}
            className="btn-primary">
            {t.common.continue}
            <IconGlyph name="arrow-right" />
          </button>
        </ActionBar>
        </div>
      </main>
    </>
  );
}
