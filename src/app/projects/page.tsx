'use client';

import Link from 'next/link';
import Image from 'next/image';
import Header from '@/components/Header';
import { IconGlyph, PageIntro } from '@/components/EditorialUI';
import { OneKeyCard } from '@/components/onekey';
import { useGardenStore } from '@/store/useGardenStore';
import { useT } from '@/lib/i18n';

export default function ProjectsPage() {
  const t = useT();
  const { user, selectedConcept, previewVersions, previewImage, climateData, recommendations } = useGardenStore();
  const latestImage = previewVersions[0]?.imageUrl || previewImage;
  const hasCurrentProject = Boolean(latestImage || selectedConcept || recommendations.length);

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

          {hasCurrentProject ? (
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
              <OneKeyCard className="overflow-hidden p-2">
                {latestImage ? (
                  <Image src={latestImage} alt="Latest garden design" width={960} height={720} unoptimized className="aspect-[4/3] w-full rounded-2xl object-cover" />
                ) : (
                  <div className="flex aspect-[4/3] items-center justify-center rounded-2xl border border-white/10 bg-white/[0.08] text-app-primary">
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
