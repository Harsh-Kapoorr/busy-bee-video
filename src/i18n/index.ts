import en from './en.json';

export type LocaleKey = keyof typeof en;

const dictionaries: Record<string, Record<string, string>> = {
  en,
};

export function t(key: LocaleKey, locale = 'en'): string {
  const dict = dictionaries[locale] ?? dictionaries.en;
  return dict?.[key] ?? en[key] ?? key;
}
