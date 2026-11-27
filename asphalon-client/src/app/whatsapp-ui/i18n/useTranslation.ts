import { useMemo } from 'react';
import { translations, TranslationKey } from './translations';
import en from './translations';

/**
 * Detects the user's browser language and returns a translation function.
 * Falls back to English if the detected language is not supported.
 */
function detectLanguage(): string {
  const browserLang = navigator.language || (navigator as any).userLanguage || 'en';
  // Extract base language code (e.g., "en-US" -> "en")
  const base = browserLang.split('-')[0].toLowerCase();
  return base in translations ? base : 'en';
}

const detectedLang = detectLanguage();

export function useTranslation() {
  const t = useMemo(() => {
    const strings = translations[detectedLang] || en;
    return (key: TranslationKey, replacements?: Record<string, string>): string => {
      let value = strings[key] || en[key] || key;
      if (replacements) {
        for (const [k, v] of Object.entries(replacements)) {
          value = value.replace(`{{${k}}}`, v);
        }
      }
      return value;
    };
  }, []);

  return { t, lang: detectedLang };
}
