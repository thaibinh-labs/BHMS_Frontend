import { createInstance, type i18n } from 'i18next';
import { useCallback } from 'react';
import { initReactI18next, useTranslation } from 'react-i18next';

import {
  detectLanguage,
  languageStorageKey,
  normalizeLanguage,
  type Language,
} from './language';
import { resources, type Translate } from './resources';

const initializeI18n = (instance: i18n, language: Language) => {
  void instance.init({
    resources,
    lng: language,
    fallbackLng: 'vi',
    supportedLngs: ['vi', 'en'],
    defaultNS: 'common',
    ns: Object.keys(resources.vi),
    initAsync: false,
    returnNull: false,
    interpolation: { escapeValue: false },
    react: { useSuspense: false },
  });

  return instance;
};

export const createAppI18n = (language: Language = 'vi') =>
  initializeI18n(createInstance(), language);

export const appI18n = initializeI18n(
  createInstance().use(initReactI18next),
  'vi',
);

export const getLanguage = (): Language =>
  normalizeLanguage(appI18n.resolvedLanguage) ?? 'vi';

export const translatorFor =
  (instance: i18n): Translate =>
  (key, values) =>
    instance.t(key, values ?? {});

export const translate: Translate = (key, values) =>
  appI18n.t(key, values ?? {});

export const useTranslate = (): Translate => {
  const { i18n: instance } = useTranslation();

  const language = instance.resolvedLanguage;

  return useCallback(
    (key, values) => instance.t(key, { ...values, lng: language }),
    [instance, language],
  );
};

export const initializeLanguage = () => {
  let storage: Storage | undefined;

  try {
    storage = window.localStorage;
  } catch {
    /* Use browser preference. */
  }

  const language = detectLanguage(
    storage,
    navigator.languages ?? [navigator.language],
  );
  void appI18n.changeLanguage(language);
  document.documentElement.lang = language;
};

export const selectLanguage = async (
  language: Language,
  instance: i18n = appI18n,
) => {
  await instance.changeLanguage(language);
  document.documentElement.lang = language;

  try {
    localStorage.setItem(languageStorageKey, language);
  } catch {
    /* Selection still works. */
  }
};

export const useLanguage = (): Language => {
  const { i18n } = useTranslation();

  return normalizeLanguage(i18n.resolvedLanguage) ?? 'vi';
};
