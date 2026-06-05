'use client';

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import en from './en';
import zh from './zh';
import type { Translations } from './en';

type Language = 'en' | 'zh';

interface I18nContextType {
  lang: Language;
  setLang: (lang: Language) => void;
  t: Translations;
}

const I18nContext = createContext<I18nContextType>({
  lang: 'en',
  setLang: () => {},
  t: en,
});

const translations: Record<Language, Translations> = { en, zh };

function getStoredLang(): Language {
  if (typeof window === 'undefined') return 'en';
  const stored = localStorage.getItem('garden-ai-lang');
  if (stored === 'zh' || stored === 'en') return stored;
  // Auto-detect browser language
  const browserLang = navigator.language;
  if (browserLang.startsWith('zh')) return 'zh';
  return 'en';
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>('en');

  useEffect(() => {
    setLangState(getStoredLang());
  }, []);

  const setLang = useCallback((newLang: Language) => {
    setLangState(newLang);
    localStorage.setItem('garden-ai-lang', newLang);
  }, []);

  return (
    <I18nContext.Provider value={{ lang, setLang, t: translations[lang] }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useT(): Translations {
  return useContext(I18nContext).t;
}

export function useLang(): [Language, (lang: Language) => void] {
  const { lang, setLang } = useContext(I18nContext);
  return [lang, setLang];
}
