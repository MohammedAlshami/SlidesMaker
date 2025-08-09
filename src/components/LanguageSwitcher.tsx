'use client';

import { useState } from 'react';
import { useTranslation, type Locale } from '@/hooks/useTranslation';

const languageNames: Record<Locale, string> = {
  en: 'English',
  ar: 'العربية',
  ms: 'Bahasa Melayu',
  zh: '中文',
  es: 'Español',
  hi: 'हिन्दी',
  ru: 'Русский',
  ja: '日本語',
  ur: 'اردو',
  de: 'Deutsch',
  fr: 'Français',
  pt: 'Português',
};

export default function LanguageSwitcher() {
  const { locale, changeLocale, availableLocales } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2 px-3 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors"
      >
        <span>{languageNames[locale]}</span>
        <svg
          className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg border border-gray-200 z-50 max-h-60 overflow-y-auto">
          <div className="py-1">
            {availableLocales.map((lang) => (
              <button
                key={lang}
                onClick={() => {
                  changeLocale(lang);
                  setIsOpen(false);
                }}
                className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-100 transition-colors ${
                  locale === lang ? 'bg-gray-50 text-gray-900' : 'text-gray-700'
                }`}
              >
                {languageNames[lang]}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
} 