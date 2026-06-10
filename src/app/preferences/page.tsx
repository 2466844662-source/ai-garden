'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Header from '@/components/Header';
import { ActionBar, PageIntro } from '@/components/EditorialUI';
import { OneKeyButton, OneKeyCard, OneKeyChoice } from '@/components/onekey';
import { BriefChips, useAnswerPreview } from '@/components/GardenStudioVisuals';
import { defaultPreferences, preferenceQuestions } from '@/lib/design';
import { useLang, useT } from '@/lib/i18n';
import { useGardenStore } from '@/store/useGardenStore';
import type { PreferenceAnswers } from '@/types';

type QuestionId = (typeof preferenceQuestions)[number]['id'];
type DraftPreferenceAnswers = Partial<PreferenceAnswers> & {
  colors?: string[];
  plantMood?: string[];
  avoid?: string[];
};

export default function PreferencesPage() {
  const router = useRouter();
  const t = useT();
  const [lang] = useLang();
  const {
    photo,
    climateData,
    preferences,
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
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<DraftPreferenceAnswers>(preferences || { colors: [], plantMood: [], avoid: [] });
  const [extraNotes, setExtraNotes] = useState(preferences?.extraNotes || '');

  useEffect(() => {
    setCurrentStep(4);
    if (!photo) router.push('/upload');
    else if (!climateData) router.push('/location');
  }, [photo, climateData, router, setCurrentStep]);

  const question = preferenceQuestions[index];
  const isLast = index === preferenceQuestions.length - 1;
  const zhQuestionText: Record<QuestionId, { title: string; helper: string }> = {
    purpose: { title: '你希望这个花园主要用来做什么？', helper: '选择你最想从这个空间获得的体验。' },
    style: { title: '哪种风格最接近你的喜好？', helper: '之后可以在效果图反馈里继续调整。' },
    maintenance: { title: '你能接受多少维护工作？', helper: '这会影响植物选择和种植密度。' },
    budget: { title: '设计应该控制在什么预算水平？', helper: '第一版可以先做大致估算。' },
    preserveExisting: { title: '是否需要保留现有植物？', helper: '前期先不做植物识别，只告诉 AI 保留策略。' },
    colors: { title: '你希望哪些颜色主导植物搭配？', helper: '可以多选，AI 会和绿色植物一起平衡。' },
    plantMood: { title: '你喜欢怎样的植物氛围？', helper: '这会让设计不只是植物名称，而是更有性格。' },
    avoid: { title: '有什么需要避免的吗？', helper: '例如宠物、过敏、维护量或个人喜好。' },
  };
  const zhOptionText: Record<string, string> = {
    'Relaxing outdoor retreat': '放松的户外休憩空间',
    'Family gathering spot': '家庭聚会空间',
    'Low-water curb appeal': '节水型门前景观',
    'Pollinator-friendly garden': '吸引蜂蝶的友好花园',
    'Natural cottage garden': '自然乡村花园',
    'Modern minimal garden': '现代极简花园',
    'Mediterranean courtyard': '地中海庭院',
    'Wild native meadow': '野趣本土草甸',
    low: '低',
    medium: '中',
    high: '高',
    'not-sure': '不确定',
    replace: '不保留，重新设计',
    'keep-mature': '尽量保留成熟植物',
    'keep-marked': '保留我说明的区域',
    green: '绿色',
    purple: '紫色',
    white: '白色',
    pink: '粉色',
    yellow: '黄色',
    blue: '蓝色',
    'soft texture': '柔和质感',
    'seasonal flowers': '季节花朵',
    'fragrant herbs': '芳香草本',
    'architectural shapes': '建筑感形态',
    'native habitat': '本土生态感',
    'thorny plants': '带刺植物',
    'high-maintenance plants': '高维护植物',
    'strong fragrance': '浓烈香味',
    'messy fruit': '容易掉果',
    'bright orange flowers': '鲜橙色花朵',
  };
  const displayQuestion = lang === 'zh' ? zhQuestionText[question.id] : question;
  const displayOption = (option: string) => (lang === 'zh' ? zhOptionText[option] || option : option);

  const selectedValues = useMemo(() => {
    const value = answers[question.id as keyof PreferenceAnswers];
    if (!value) return [];
    return Array.isArray(value) ? value : [String(value)];
  }, [answers, question.id]);
  const answerPreview = useAnswerPreview(answers);

  const updateAnswer = (id: QuestionId, option: string, multi?: boolean) => {
    setAnswers((current) => {
      if (multi) {
        const currentValues = current[id as keyof PreferenceAnswers];
        const values = Array.isArray(currentValues) ? currentValues : [];
        const nextValues = values.includes(option)
          ? values.filter((value) => value !== option)
          : [...values, option];
        return { ...current, [id]: nextValues };
      }
      return { ...current, [id]: option };
    });
  };

  const handleNext = () => {
    if (!isLast) {
      setIndex((current) => current + 1);
      return;
    }
    const nextPreferences: PreferenceAnswers = {
      ...defaultPreferences,
      ...answers,
      colors: answers.colors?.length ? answers.colors : defaultPreferences.colors,
      plantMood: answers.plantMood?.length ? answers.plantMood : defaultPreferences.plantMood,
      avoid: answers.avoid || [],
      extraNotes,
    };
    setPreferences(nextPreferences);
    setRecommendations([]);
    setDesignConcepts([]);
    setSelectedConcept(null);
    setPreviewImage(null);
    setPreviewVersions([]);
    setSeasonalPreviewVersions([]);
    setSelectedSeason('spring');
    setPreviewFeedback(null);
    router.push('/suggestions');
  };

  if (!climateData) return null;

  return (
    <>
      <Header />
      <main className="page-shell animate-fade-in">
        <div className="page-container grid gap-6 lg:grid-cols-[18rem_1fr]">
          <aside className="editorial-card hidden h-fit p-5 lg:block">
            <p className="section-eyebrow">{t.preferences.aiInterview}</p>
            <h2 className="mt-2 text-xl font-bold text-app-text">{t.preferences.designBrief}</h2>
            <div className="mt-4">
              <BriefChips preferences={answers} climateData={climateData} />
            </div>
            <div className="mt-5 space-y-3">
              {preferenceQuestions.map((item, itemIndex) => (
                <div key={item.id} className={`rounded-2xl px-3 py-2 text-sm font-semibold ${itemIndex === index ? 'bg-app-primary/[0.12] text-app-primary' : itemIndex < index ? 'text-app-primary' : 'text-app-muted'}`}>
                  {itemIndex + 1}. {lang === 'zh' ? zhQuestionText[item.id].title : item.title}
                </div>
              ))}
            </div>
          </aside>

          <section className="flow-container lg:max-w-3xl">
            <PageIntro
              eyebrow={`${t.preferences.stepQuestion} ${index + 1} ${t.preferences.of} ${preferenceQuestions.length}`}
              title={displayQuestion.title}
              copy={displayQuestion.helper}
            />

            <OneKeyCard className="p-5 sm:p-6">
              <div className="mb-5 rounded-2xl border border-white/10 bg-white/[0.08] p-4">
                <p className="text-sm font-semibold text-app-primary">{t.preferences.liveBrief}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {answerPreview.map((item) => (
                    <span key={item} className="rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-xs font-semibold text-app-text">
                      {item}
                    </span>
                  ))}
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {question.options.map((option) => (
                  <OneKeyChoice
                    key={option}
                    selected={selectedValues.includes(option)}
                    onClick={() => updateAnswer(question.id, option, 'multi' in question && question.multi)}
                  >
                    {displayOption(option)}
                  </OneKeyChoice>
                ))}
              </div>

              {isLast && (
                <div className="mt-6">
                  <label htmlFor="extraNotes" className="mb-2 block text-sm font-semibold text-app-text">
                    {t.preferences.extraLabel}
                  </label>
                  <textarea
                    id="extraNotes"
                    value={extraNotes}
                    onChange={(event) => setExtraNotes(event.target.value)}
                    className="input-field min-h-32 resize-y"
                    placeholder={t.preferences.extraPlaceholder}
                  />
                </div>
              )}
            </OneKeyCard>

            <ActionBar>
              <div className="flex gap-2">
                <Link href="/location" className="btn-ghost">
                  {t.common.back}
                </Link>
                {index > 0 && (
                  <OneKeyButton variant="ghost" onClick={() => setIndex((current) => current - 1)}>
                    {t.preferences.previous}
                  </OneKeyButton>
                )}
              </div>
              <OneKeyButton onClick={handleNext}>
                {isLast ? t.preferences.generateRecommendations : t.common.continue}
              </OneKeyButton>
            </ActionBar>
          </section>
        </div>
      </main>
    </>
  );
}
