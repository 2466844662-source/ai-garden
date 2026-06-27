'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import Header from '@/components/Header';
import { IconGlyph, PageIntro } from '@/components/EditorialUI';
import { OneKeyCard } from '@/components/onekey';
import { useGardenStore } from '@/store/useGardenStore';
import { useLang, useT } from '@/lib/i18n';
import { createClient } from '@/lib/supabase/client';
import { createGardenAssetSignedUrl } from '@/lib/supabase/storage';
import type { Database } from '@/lib/supabase/types';
import type {
  ClimateData,
  DesignConcept,
  GardenAnalysis,
  IdentifiedPlant,
  LocationData,
  PlantRecommendation,
  PreferenceAnswers,
  PreviewVersion,
  SeasonalPreviewVersion,
} from '@/types';

type GardenPlanRow = Database['public']['Tables']['garden_plans']['Row'];

interface SavedGardenPlan {
  id: string;
  createdAt: string;
  title: string;
  description: string;
  photoUrl: string | null;
  previewImageUrl: string | null;
  sourceType: string | null;
  climateZone: string | null;
  locationData: LocationData | null;
  climateData: ClimateData | null;
  preferences: PreferenceAnswers | null;
  designConcept: DesignConcept | null;
  gardenAnalysis: GardenAnalysis | null;
  identifiedPlants: IdentifiedPlant[];
  recommendations: PlantRecommendation[];
  previewVersions: PreviewVersion[];
  seasonalPreviewVersions: SeasonalPreviewVersion[];
}

function asObject<T>(value: unknown): T | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as T;
}

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function safeImageUrl(value?: string | null) {
  if (!value || value === '[stored-in-browser]') return null;
  return value;
}

export default function ProjectsPage() {
  const router = useRouter();
  const t = useT();
  const [lang] = useLang();
  const {
    user,
    selectedConcept,
    previewVersions,
    previewImage,
    gardenInstalledAt,
    climateData,
    recommendations,
    setPhoto,
    setPhotoPreview,
    setLocation,
    setClimateData,
    setPreferences,
    setIdentifiedPlants,
    setRecommendations,
    setSelectedConcept,
    setPreviewImage,
    setPreviewVersions,
    setSeasonalPreviewVersions,
    setPreviewFeedback,
    setGardenAnalysis,
    setCurrentStep,
    setUser,
  } = useGardenStore();
  const [savedPlans, setSavedPlans] = useState<SavedGardenPlan[]>([]);
  const [isLoadingSaved, setIsLoadingSaved] = useState(false);
  const [savedError, setSavedError] = useState(false);
  const latestImage = previewVersions[0]?.imageUrl || previewImage;
  const hasCurrentProject = Boolean(latestImage || selectedConcept || recommendations.length);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) {
      setSavedPlans([]);
      return;
    }

    let cancelled = false;
    const loadSavedPlans = async () => {
      setIsLoadingSaved(true);
      setSavedError(false);
      try {
        const { data: { user: sessionUser }, error: userError } = await supabase.auth.getUser();
        const activeUser = user || (sessionUser ? { id: sessionUser.id, email: sessionUser.email } : null);
        if (userError || !activeUser) {
          if (userError) console.error('Saved plans user lookup failed:', userError);
          if (!cancelled) {
            setSavedPlans([]);
            setIsLoadingSaved(false);
          }
          return;
        }
        if (!user && activeUser) setUser(activeUser);

        const { data, error } = await supabase
          .from('garden_plans')
          .select(
            'id, created_at, photo_url, preview_image_url, preview_source_type, climate_zone, location_data, climate_data, preferences, design_concept, garden_analysis, identified_plants, plant_recommendations, preview_versions, seasonal_preview_versions'
          )
          .eq('user_id', activeUser.id)
          .order('created_at', { ascending: false })
          .limit(8);

        if (cancelled) return;
        if (error) {
          console.error('Saved plans query failed:', error);
          setSavedError(true);
          setSavedPlans([]);
          setIsLoadingSaved(false);
          return;
        }

        const plans = await Promise.all(
          ((data || []) as GardenPlanRow[]).map(async (row) => {
            const photoUrl = safeImageUrl(await createGardenAssetSignedUrl(supabase, row.photo_url));
            const previewImageUrl = safeImageUrl(await createGardenAssetSignedUrl(supabase, row.preview_image_url));
            const designConcept = asObject<DesignConcept>(row.design_concept);
            const gardenAnalysis = asObject<GardenAnalysis>(row.garden_analysis);
            const rawPreviewVersions = asArray<PreviewVersion>(row.preview_versions);
            return {
              id: row.id,
              createdAt: row.created_at,
              title: designConcept?.name || t.projects.draft,
              description: designConcept?.description || gardenAnalysis?.designStrategy || t.projects.draftDesc,
              photoUrl,
              previewImageUrl,
              sourceType: row.preview_source_type,
              climateZone: row.climate_zone,
              locationData: asObject<LocationData>(row.location_data),
              climateData: asObject<ClimateData>(row.climate_data),
              preferences: asObject<PreferenceAnswers>(row.preferences),
              designConcept,
              gardenAnalysis,
              identifiedPlants: asArray<IdentifiedPlant>(row.identified_plants),
              recommendations: asArray<PlantRecommendation>(row.plant_recommendations),
              previewVersions: rawPreviewVersions
                .map((version, index) => ({
                  ...version,
                  imageUrl: safeImageUrl(index === 0 && previewImageUrl ? previewImageUrl : version.imageUrl) || '',
                }))
                .filter((version) => version.imageUrl),
              seasonalPreviewVersions: asArray<SeasonalPreviewVersion>(row.seasonal_preview_versions)
                .map((version) => ({ ...version, imageUrl: safeImageUrl(version.imageUrl) || '' }))
                .filter((version) => version.imageUrl),
            };
          })
        );

        if (!cancelled) {
          setSavedPlans(plans);
          setIsLoadingSaved(false);
        }
      } catch (error) {
        console.error('Saved plans load failed:', error);
        if (cancelled) return;
        setSavedError(true);
        setSavedPlans([]);
        setIsLoadingSaved(false);
      }
    };

    loadSavedPlans();
    return () => {
      cancelled = true;
    };
  }, [setUser, t.projects.draft, t.projects.draftDesc, user]);

  const openSavedPlan = (plan: SavedGardenPlan) => {
    setPhoto(plan.photoUrl);
    setPhotoPreview(plan.photoUrl);
    setLocation(plan.locationData);
    setClimateData(plan.climateData);
    setPreferences(plan.preferences);
    setIdentifiedPlants(plan.identifiedPlants);
    setRecommendations(plan.recommendations);
    setSelectedConcept(plan.designConcept);
    setGardenAnalysis(plan.gardenAnalysis);
    setPreviewImage(plan.previewImageUrl);
    setPreviewVersions(plan.previewVersions);
    setSeasonalPreviewVersions(plan.seasonalPreviewVersions);
    setPreviewFeedback(null);
    setCurrentStep(6);
    router.push('/summary');
  };

  return (
    <>
      <Header />
      <main className="page-shell animate-fade-in">
        <div className="page-container">
          <PageIntro
            eyebrow={t.projects.eyebrow}
            title={t.projects.title}
            copy={t.projects.subtitle}
          />

          {user && (
            <section className="mb-8">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-app-primary">{t.projects.savedPlans}</p>
                  <h2 className="mt-1 text-2xl font-semibold text-app-text">{t.projects.savedProjects}</h2>
                </div>
                {isLoadingSaved && <span className="text-sm font-semibold text-app-muted">{t.projects.loadingSaved}</span>}
              </div>

              {savedError ? (
                <OneKeyCard className="p-5 text-sm font-semibold text-app-danger">{t.projects.savedLoadFailed}</OneKeyCard>
              ) : savedPlans.length > 0 ? (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {savedPlans.map((plan) => (
                    <OneKeyCard key={plan.id} className="overflow-hidden p-2">
                      <div className="relative">
                        {plan.previewImageUrl || plan.photoUrl ? (
                          <Image
                            src={plan.previewImageUrl || plan.photoUrl || ''}
                            alt={plan.title}
                            width={720}
                            height={540}
                            unoptimized
                            className="aspect-[4/3] w-full rounded-2xl object-cover"
                          />
                        ) : (
                          <div className="flex aspect-[4/3] items-center justify-center rounded-2xl border border-app-border/[0.10] bg-app-border/[0.04] text-app-primary">
                            {t.projects.inProgress}
                          </div>
                        )}
                        {plan.sourceType && (
                          <span className="absolute right-3 top-3 rounded-full border border-white/15 bg-black/45 px-3 py-1 text-xs font-semibold text-white backdrop-blur-xl">
                            {plan.sourceType === 'image-edit' ? t.projects.imageEditSource : t.projects.conceptSource}
                          </span>
                        )}
                      </div>
                      <div className="p-3">
                        <p className="text-xs font-semibold text-app-primary">
                          {new Date(plan.createdAt).toLocaleDateString()} {plan.climateZone ? ` / ${plan.climateZone}` : ''}
                        </p>
                        <h3 className="mt-2 line-clamp-1 text-lg font-semibold text-app-text">{plan.title}</h3>
                        <p className="mt-1 line-clamp-2 text-sm leading-6 text-app-muted">{plan.description}</p>
                        <div className="mt-4 flex items-center justify-between gap-3">
                          <span className="text-xs font-semibold text-app-muted">
                            {plan.recommendations.length} {t.projects.plantRecommendations}
                          </span>
                          <button onClick={() => openSavedPlan(plan)} className="btn-secondary min-h-10 px-4 text-sm">
                            {t.projects.openSaved}
                          </button>
                        </div>
                      </div>
                    </OneKeyCard>
                  ))}
                </div>
              ) : (
                <OneKeyCard className="p-5 text-sm font-semibold text-app-muted">{t.projects.noSavedYet}</OneKeyCard>
              )}
            </section>
          )}

          {hasCurrentProject ? (
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
              <OneKeyCard className="overflow-hidden p-2">
                {latestImage ? (
                  <Image src={latestImage} alt="Latest garden design" width={960} height={720} unoptimized className="aspect-[4/3] w-full rounded-2xl object-cover" />
                ) : (
                  <div className="flex aspect-[4/3] items-center justify-center rounded-2xl border border-app-border/[0.10] bg-app-border/[0.04] text-app-primary">
                    {t.projects.inProgress}
                  </div>
                )}
              </OneKeyCard>

              <OneKeyCard className="h-fit p-5">
                <p className="text-sm font-semibold text-app-primary">{t.projects.currentPlan}</p>
                <h2 className="mt-2 text-xl font-semibold text-app-text">{selectedConcept?.name || t.projects.draft}</h2>
                <p className="mt-2 text-sm leading-6 text-app-muted">
                  {selectedConcept?.description || t.projects.draftDesc}
                </p>
                <div className="mt-4 space-y-2 text-sm text-app-muted">
                  <p>{climateData ? `${Math.round(climateData.avgTemp)}°F average / ${climateData.humidity}% humidity` : t.projects.climateMissing}</p>
                  <p>{recommendations.length} {t.projects.plantRecommendations}</p>
                  <p>{previewVersions.length} {t.projects.generatedVersions}</p>
                </div>
                <div className="mt-5 flex flex-col gap-2">
                  <Link href={latestImage ? '/summary' : '/upload'} className="btn-primary">
                    {latestImage ? t.projects.openSummary : t.projects.continueDesign}
                  </Link>
                  <Link href="/upload" className="btn-secondary">
                    {t.projects.startNew}
                  </Link>
                  {gardenInstalledAt && (
                    <Link href="/assistant" className="btn-secondary">
                      {lang === 'zh' ? '养护周报' : 'Care report'}
                    </Link>
                  )}
                </div>
              </OneKeyCard>
            </div>
          ) : (
            <OneKeyCard className="p-8 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-app-primary/25 bg-app-primary/[0.15] text-app-primary">
                <IconGlyph name="file" className="h-8 w-8" />
              </div>
              <h2 className="mt-5 text-xl font-semibold text-app-text">{t.projects.emptyTitle}</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-app-muted">
                {user ? t.projects.emptyUser : t.projects.emptyGuest}
              </p>
              <Link href="/upload" className="btn-primary mt-6">
                {t.projects.startDesigning}
              </Link>
            </OneKeyCard>
          )}
        </div>
      </main>
    </>
  );
}
