'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import { IconGlyph, PageIntro } from '@/components/EditorialUI';
import { OneKeyCard } from '@/components/onekey';
import { buildV11AssistantPlan, type CareTask, type CareTaskPriority } from '@/lib/v11-assistant';
import { useLang } from '@/lib/i18n';
import { useGardenStore } from '@/store/useGardenStore';

const pageCopy = {
  en: {
    eyebrow: 'v1.1 Post-install Care Preview',
    title: 'Preview post-planting care',
    subtitle: 'The mobile app and push service are not built yet. For now, the web app only previews the care plan that future app reminders and gardener links can use.',
    noPlanTitle: 'No active garden plan yet',
    noPlanBody: 'Start with a photo and recommendations. The assistant will turn that design into profiles, tasks, and trend scores.',
    startDesign: 'Start a design',
    openSummary: 'Open summary',
    profiles: 'Plant profiles',
    tasks: 'Care tasks',
    weekly: 'Weekly report',
    seasonal: 'Seasonal reminders',
    trends: 'California trends',
    notification: 'Future app reminder channel',
    notificationBody: 'The mobile app is a later product. These options only describe the intended reminder model and do not send notifications today.',
    weeklyEmail: 'Weekly email',
    push: 'Push reminder',
    quiet: 'Quiet mode',
    markDone: 'Mark done',
    done: 'Done',
    match: 'Garden Match',
    local: 'Local Trend',
    source: 'Source',
    updated: 'Updated',
    water: 'water',
    sun: 'sun',
    maintenance: 'maintenance',
    risks: 'Watch list',
    emptyTasks: 'No care tasks generated yet.',
    appService: 'Future app and gardener service',
    appPushTitle: 'Future app push',
    appPushBody: 'When the app is developed, weekly care, weather risk, and seasonal tasks can become push reminders.',
    gardenerTitle: 'Future gardener links',
    gardenerBody: 'A later service layer can connect tasks that need human help to vetted local gardeners.',
    future: 'Not live yet',
  },
  zh: {
    eyebrow: 'v1.1 种植后养护预览',
    title: '先预览种植后的养护计划',
    subtitle: '移动 App 和推送服务还没有开发。当前网页只预览未来 App 提醒和园丁链接可使用的养护计划。',
    noPlanTitle: '还没有当前花园方案',
    noPlanBody: '先从照片和推荐植物开始。养护助手会把设计方案转成档案、任务和趋势分数。',
    startDesign: '开始设计',
    openSummary: '打开总结',
    profiles: '植物档案',
    tasks: '养护任务',
    weekly: '周报',
    seasonal: '季节提醒',
    trends: '加州趋势',
    notification: '未来 App 提醒渠道',
    notificationBody: '移动 App 是后续产品。这里的选项只表达未来提醒模型，当前不会发送推送。',
    weeklyEmail: '每周邮件',
    push: '推送提醒',
    quiet: '安静模式',
    markDone: '标记完成',
    done: '已完成',
    match: 'Garden Match',
    local: 'Local Trend',
    source: '来源',
    updated: '更新',
    water: '水耗',
    sun: '日照',
    maintenance: '维护',
    risks: '关注事项',
    emptyTasks: '还没有生成养护任务。',
    appService: '未来 App 与园丁服务',
    appPushTitle: '未来 App 推送',
    appPushBody: '等 App 开发后，周报、天气风险和季节养护任务可以变成推送提醒。',
    gardenerTitle: '未来园丁链接',
    gardenerBody: '后续服务层可以把需要人工协助的任务连接到本地认证园丁。',
    future: '尚未上线',
  },
};

const priorityClass: Record<CareTaskPriority, string> = {
  high: 'border-app-warning/25 bg-app-warning/[0.08] text-app-warning',
  medium: 'border-app-primary/20 bg-app-primary/[0.08] text-app-primary',
  low: 'border-app-border/[0.10] bg-app-border/[0.04] text-app-muted',
};

function stableDate(value: string) {
  return value.slice(0, 10);
}

export default function AssistantPage() {
  const [lang] = useLang();
  const locale = lang === 'zh' ? 'zh' : 'en';
  const copy = pageCopy[locale];
  const {
    recommendations,
    climateData,
    location,
    preferences,
    gardenAnalysis,
    selectedConcept,
    previewVersions,
    previewImage,
    gardenInstalledAt,
    setCurrentStep,
  } = useGardenStore();
  const [doneTaskIds, setDoneTaskIds] = useState<string[]>([]);
  const [notificationMode, setNotificationMode] = useState<'weekly' | 'push' | 'quiet'>('weekly');
  const hasPlan = Boolean(recommendations.length || gardenAnalysis || selectedConcept);

  const plan = useMemo(
    () =>
      buildV11AssistantPlan({
        recommendations,
        climateData,
        location,
        preferences,
        gardenAnalysis,
        locale,
      }),
    [recommendations, climateData, location, preferences, gardenAnalysis, locale]
  );

  const latestImage = previewVersions[0]?.imageUrl || previewImage;
  const careUnlocked = hasPlan && Boolean(gardenInstalledAt);
  const toggleDone = (task: CareTask) => {
    setDoneTaskIds((current) =>
      current.includes(task.id) ? current.filter((id) => id !== task.id) : [...current, task.id]
    );
  };

  useEffect(() => { setCurrentStep(0); }, [setCurrentStep]);

  return (
    <>
      <Header />
      <main className="page-shell animate-fade-in">
        <div className="page-container">
          <PageIntro eyebrow={copy.eyebrow} title={copy.title} copy={copy.subtitle}>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/upload" className="btn-primary">
                {copy.startDesign}
                <IconGlyph name="arrow-right" />
              </Link>
              {hasPlan && (
                <Link href="/summary" className="btn-secondary">
                  {copy.openSummary}
                </Link>
              )}
            </div>
          </PageIntro>

          {!hasPlan && (
            <OneKeyCard className="mb-6 p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-xl font-semibold text-app-text">{copy.noPlanTitle}</h2>
                  <p className="mt-2 max-w-2xl text-sm leading-6 text-app-muted">{copy.noPlanBody}</p>
                </div>
                <Link href="/upload" className="btn-primary shrink-0">
                  {copy.startDesign}
                </Link>
              </div>
            </OneKeyCard>
          )}

          {hasPlan && !careUnlocked && (
            <OneKeyCard className="mb-6 p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-xl font-semibold text-app-text">
                    {locale === 'zh' ? '养护周报会在种植完成后开启' : 'Care reports unlock after planting'}
                  </h2>
                  <p className="mt-2 max-w-2xl text-sm leading-6 text-app-muted">
                    {locale === 'zh'
                      ? '请先在设计总结页确认这个方案已经实际种植完成。确认后，这里会显示网页版养护预览；App 推送和园丁链接仍是后续能力。'
                      : 'Confirm on the summary page that this design has actually been planted. After that, this page shows a web care preview; app push and gardener links remain future capabilities.'}
                  </p>
                </div>
                <Link href="/summary" className="btn-primary shrink-0">
                  {copy.openSummary}
                </Link>
              </div>
            </OneKeyCard>
          )}

          {!careUnlocked && (
            <OneKeyCard className="p-6">
              <div className="flex min-h-64 items-center justify-center rounded-2xl border border-app-border/[0.10] bg-app-border/[0.03] text-center">
                <div className="max-w-md">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-app-primary/20 bg-app-primary/[0.10] text-app-primary">
                    <IconGlyph name="leaf" className="h-8 w-8" />
                  </div>
                  <h2 className="mt-5 text-xl font-semibold text-app-text">
                    {locale === 'zh' ? '这里不是设计入口' : 'This is not a design entry point'}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-app-muted">
                    {locale === 'zh'
                      ? '周报预览属于花园落地后的长期服务。App 推送和园丁链接还未开发，后续再接入。'
                      : 'Care report previews are post-installation services. App push and gardener links are not built yet and can be connected later.'}
                  </p>
                </div>
              </div>
            </OneKeyCard>
          )}

          {careUnlocked && <section className="grid gap-5 lg:grid-cols-[1.05fr_.95fr]">
            <OneKeyCard className="overflow-hidden p-0">
              <div className="grid min-h-full gap-0 md:grid-cols-[.9fr_1.1fr]">
                <div className="relative min-h-64 bg-app-border/[0.05]">
                  {latestImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={latestImage} alt="" className="h-full min-h-64 w-full object-cover" />
                  ) : (
                    <div className="flex h-full min-h-64 items-center justify-center text-app-primary">
                      <IconGlyph name="leaf" className="h-16 w-16" />
                    </div>
                  )}
                </div>
                <div className="p-5 sm:p-6">
                  <p className="section-eyebrow">{copy.weekly}</p>
                  <h2 className="mt-2 text-2xl font-semibold leading-tight text-app-text">{plan.weeklyReport.title}</h2>
                  <p className="mt-3 text-sm leading-6 text-app-muted">{plan.weeklyReport.summary}</p>
                  <div className="mt-5 grid gap-3 sm:grid-cols-3">
                    {plan.weeklyReport.metrics.map((metric) => (
                      <div key={metric.label} className="rounded-2xl border border-app-border/[0.10] bg-app-border/[0.03] p-3">
                        <p className="text-xs font-semibold text-app-muted">{metric.label}</p>
                        <p className={`mt-1 text-lg font-semibold ${metric.tone === 'watch' ? 'text-app-warning' : metric.tone === 'good' ? 'text-app-primary' : 'text-app-text'}`}>
                          {metric.value}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-5">
                    <p className="text-sm font-semibold text-app-text">{copy.risks}</p>
                    <ul className="mt-2 space-y-2">
                      {plan.weeklyReport.risks.map((risk) => (
                        <li key={risk} className="flex gap-2 text-sm leading-6 text-app-muted">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-app-warning" />
                          <span>{risk}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </OneKeyCard>

            <OneKeyCard className="p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="section-eyebrow">{copy.notification}</p>
                  <h2 className="mt-2 text-2xl font-semibold text-app-text">{copy.tasks}</h2>
                </div>
                <span className="rounded-full border border-app-primary/20 bg-app-primary/[0.08] px-3 py-1 text-xs font-semibold text-app-primary">
                  {doneTaskIds.length}/{plan.tasks.length}
                </span>
              </div>
              <p className="mt-2 text-sm leading-6 text-app-muted">{copy.notificationBody}</p>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {[
                  ['weekly', copy.weeklyEmail],
                  ['push', copy.push],
                  ['quiet', copy.quiet],
                ].map(([mode, label]) => (
                  <button
                    key={mode}
                    onClick={() => setNotificationMode(mode as typeof notificationMode)}
                    className={`min-h-10 rounded-full border px-3 text-xs font-semibold transition-colors ${
                      notificationMode === mode
                        ? 'border-app-primary bg-app-primary text-app-primary-contrast'
                        : 'border-app-border/[0.10] bg-app-border/[0.03] text-app-muted'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </OneKeyCard>
          </section>}

          {careUnlocked && (
            <section className="mt-6">
              <OneKeyCard className="p-5 sm:p-6">
                <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p className="section-eyebrow">{copy.appService}</p>
                    <h2 className="mt-1 text-2xl font-semibold text-app-text">{copy.appService}</h2>
                  </div>
                  <span className="rounded-full border border-app-primary/20 bg-app-primary/[0.08] px-3 py-1 text-xs font-semibold text-app-primary">
                    {copy.future}
                  </span>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <ServiceCard title={copy.appPushTitle} body={copy.appPushBody} />
                  <ServiceCard title={copy.gardenerTitle} body={copy.gardenerBody} />
                </div>
              </OneKeyCard>
            </section>
          )}

          {careUnlocked && <section className="mt-6 grid gap-5 lg:grid-cols-[.95fr_1.05fr]">
            <OneKeyCard className="p-5 sm:p-6">
              <div className="mb-4 flex items-end justify-between gap-3">
                <div>
                  <p className="section-eyebrow">{copy.tasks}</p>
                  <h2 className="mt-1 text-2xl font-semibold text-app-text">{copy.tasks}</h2>
                </div>
              </div>
              <div className="space-y-3">
                {plan.tasks.length ? (
                  plan.tasks.map((task) => {
                    const isDone = doneTaskIds.includes(task.id);
                    return (
                      <div key={task.id} className={`rounded-2xl border p-4 transition-colors ${isDone ? 'border-app-primary/20 bg-app-primary/[0.06]' : 'border-app-border/[0.10] bg-app-border/[0.03]'}`}>
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className={`rounded-full border px-2 py-1 text-[11px] font-semibold ${priorityClass[task.priority]}`}>
                                {task.dueLabel}
                              </span>
                              {task.plantName && <span className="text-xs font-semibold text-app-muted">{task.plantName}</span>}
                            </div>
                            <h3 className={`mt-2 text-base font-semibold ${isDone ? 'text-app-primary line-through decoration-app-primary/40' : 'text-app-text'}`}>{task.title}</h3>
                            <p className="mt-1 text-sm leading-6 text-app-muted">{task.description}</p>
                          </div>
                          <button onClick={() => toggleDone(task)} className={isDone ? 'btn-secondary min-h-10 px-3 text-sm' : 'btn-primary min-h-10 px-3 text-sm'}>
                            {isDone ? copy.done : copy.markDone}
                          </button>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-sm text-app-muted">{copy.emptyTasks}</p>
                )}
              </div>
            </OneKeyCard>

            <OneKeyCard className="p-5 sm:p-6">
              <p className="section-eyebrow">{copy.profiles}</p>
              <h2 className="mt-1 text-2xl font-semibold text-app-text">{copy.profiles}</h2>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {plan.profiles.map((profile) => (
                  <article key={profile.id} className="rounded-2xl border border-app-border/[0.10] bg-app-border/[0.03] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-semibold text-app-text">{profile.name}</h3>
                        <p className="mt-1 text-xs italic text-app-muted">{profile.scientificName}</p>
                      </div>
                      <span className="rounded-full bg-app-primary/[0.10] px-2 py-1 text-xs font-semibold text-app-primary">
                        {profile.gardenMatchScore}%
                      </span>
                    </div>
                    <p className="mt-3 line-clamp-2 text-sm leading-6 text-app-muted">{profile.seasonalCue}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-semibold text-app-muted">
                      <span className="rounded-full bg-app-surface px-2 py-1">{profile.waterNeeds} {copy.water}</span>
                      <span className="rounded-full bg-app-surface px-2 py-1">{profile.sunNeeds} {copy.sun}</span>
                      <span className="rounded-full bg-app-surface px-2 py-1">{profile.maintenance} {copy.maintenance}</span>
                    </div>
                  </article>
                ))}
              </div>
            </OneKeyCard>
          </section>}

          {careUnlocked && <section className="mt-6 grid gap-5 lg:grid-cols-[.9fr_1.1fr]">
            <OneKeyCard className="p-5 sm:p-6">
              <p className="section-eyebrow">{copy.seasonal}</p>
              <h2 className="mt-1 text-2xl font-semibold text-app-text">{copy.seasonal}</h2>
              <div className="mt-5 space-y-3">
                {plan.seasonalReminders.map((task) => (
                  <div key={task.id} className="rounded-2xl border border-app-border/[0.10] bg-app-border/[0.03] p-4">
                    <span className="rounded-full border border-app-primary/20 bg-app-primary/[0.08] px-2 py-1 text-[11px] font-semibold text-app-primary">
                      {task.dueLabel}
                    </span>
                    <h3 className="mt-3 font-semibold text-app-text">{task.title}</h3>
                    <p className="mt-1 text-sm leading-6 text-app-muted">{task.description}</p>
                  </div>
                ))}
              </div>
            </OneKeyCard>

            <OneKeyCard className="p-5 sm:p-6">
              <p className="section-eyebrow">{copy.trends}</p>
              <h2 className="mt-1 text-2xl font-semibold text-app-text">{copy.trends}</h2>
              <div className="mt-5 space-y-3">
                {plan.trends.map((trend) => (
                  <article key={trend.id} className="rounded-2xl border border-app-border/[0.10] bg-app-border/[0.03] p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <h3 className="font-semibold text-app-text">{trend.title}</h3>
                        <p className="mt-1 text-sm leading-6 text-app-muted">{trend.description}</p>
                        <p className="mt-2 text-xs font-semibold text-app-muted">
                          {copy.source}: {trend.source} · {copy.updated}: {stableDate(trend.updatedAt)}
                        </p>
                      </div>
                      <div className="grid min-w-36 grid-cols-2 gap-2 text-center">
                        <ScorePill label={copy.match} value={trend.gardenMatchScore} />
                        <ScorePill label={copy.local} value={trend.localTrendScore} />
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </OneKeyCard>
          </section>}
        </div>
      </main>
    </>
  );
}

function ScorePill({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-app-primary/20 bg-app-primary/[0.08] px-3 py-2">
      <p className="text-[10px] font-semibold uppercase leading-4 text-app-muted">{label}</p>
      <p className="text-lg font-semibold text-app-primary">{value}</p>
    </div>
  );
}

function ServiceCard({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-2xl border border-app-border/[0.10] bg-app-border/[0.03] p-4">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-app-primary/[0.10] text-app-primary">
        <IconGlyph name="leaf" className="h-5 w-5" />
      </div>
      <h3 className="mt-4 font-semibold text-app-text">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-app-muted">{body}</p>
    </div>
  );
}
