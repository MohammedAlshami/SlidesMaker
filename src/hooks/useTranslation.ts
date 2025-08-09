'use client';

import { useRouter, usePathname } from 'next/navigation';
import { useMemo } from 'react';

// Import all translation files
import en from '../locales/en.json';
import ar from '../locales/ar.json';
import ms from '../locales/ms.json';
import zh from '../locales/zh.json';
import es from '../locales/es.json';
import hi from '../locales/hi.json';
import ru from '../locales/ru.json';
import ja from '../locales/ja.json';
import ur from '../locales/ur.json';
import de from '../locales/de.json';
import fr from '../locales/fr.json';
import pt from '../locales/pt.json';

const translations = {
  en,
  ar,
  ms,
  zh,
  es,
  hi,
  ru,
  ja,
  ur,
  de,
  fr,
  pt,
};

export type Locale = keyof typeof translations;

type TranslationValue = string | string[] | Record<string, any>;

export function useTranslation() {
  const router = useRouter();
  const pathname = usePathname();
  
  // Get locale from URL or default to 'en'
  const getLocaleFromPath = (): Locale => {
    const pathSegments = pathname.split('/');
    const firstSegment = pathSegments[1];
    return (firstSegment && Object.keys(translations).includes(firstSegment)) 
      ? (firstSegment as Locale) 
      : 'en';
  };

  const locale = getLocaleFromPath();

  const t = useMemo(() => {
    const currentTranslations = translations[locale] || translations.en;
    
    return function translate(key: string): TranslationValue {
      const keys = key.split('.');
      let value: any = currentTranslations;
      
      for (const k of keys) {
        if (value && typeof value === 'object' && k in value) {
          value = value[k];
        } else {
          // Fallback to English if translation not found
          let fallbackValue: any = translations.en;
          for (const fallbackKey of keys) {
            if (fallbackValue && typeof fallbackValue === 'object' && fallbackKey in fallbackValue) {
              fallbackValue = fallbackValue[fallbackKey];
            } else {
              fallbackValue = key;
              break;
            }
          }
          value = fallbackValue;
          break;
        }
      }
      
      return value;
    };
  }, [locale]);

  const changeLocale = (newLocale: Locale) => {
    const currentPath = pathname;
    const pathSegments = currentPath.split('/');
    
    // Remove existing locale from path if present
    if (Object.keys(translations).includes(pathSegments[1])) {
      pathSegments.splice(1, 1);
    }
    
    // Add new locale to path
    const newPath = `/${newLocale}${pathSegments.join('/')}`;
    router.push(newPath);
  };

  return {
    t,
    locale,
    changeLocale,
    availableLocales: Object.keys(translations) as Locale[],
  };
} 