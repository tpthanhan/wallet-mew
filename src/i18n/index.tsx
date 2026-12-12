import { createContext, useContext, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { translations, categoryKeys, type TranslationKey } from './messages';
import { money } from '../ledger';
import Storage from '../storage';

const preference = 'mew.language';
export const languages = { vi: 'Tiếng Việt', en: 'English' } as const;
type Language = keyof typeof languages;
const LanguageContext = createContext<{
  language: Language;
  selectLanguage: (language: Language) => void;
} | null>(null);

function readLanguage(): Language {
  if (Platform.OS === 'web' && typeof window === 'undefined') return 'vi';
  try {
    return Storage.getItemSync(preference) === 'en' ? 'en' : 'vi';
  } catch (error) {
    console.warn('Could not read language preference', error);
    return 'vi';
  }
}
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState(readLanguage);
  function selectLanguage(next: Language) {
    try {
      Storage.setItemSync(preference, next);
      setLanguage(next);
    } catch {
      alert(translations[language]['appearance.saveFailed']);
    }
  }
  return (
    <LanguageContext.Provider value={{ language, selectLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('Missing LanguageProvider');
  const { language } = context;
  const messages = translations[language];
  return {
    ...context,
    messages,
    t: (key: TranslationKey) => messages[key],
    categoryLabel: (value: string) => {
      const key = categoryKeys.get(value);
      return key ? messages[key] : value;
    },
    locale: language === 'en' ? 'en-US' : 'vi-VN',
    money: (amount: number) => money(amount, language === 'en' ? ',' : '.'),
  };
}
