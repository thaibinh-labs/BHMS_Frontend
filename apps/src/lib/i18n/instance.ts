import {
  createInstance,
  type BackendModule,
  type i18n,
  type Resource,
} from 'i18next';
import { useCallback } from 'react';
import { initReactI18next, useTranslation } from 'react-i18next';

import {
  detectLanguage,
  languageStorageKey,
  normalizeLanguage,
  type Language,
} from './language';
import {
  coreResources,
  type ModuleNamespace,
  type Translate,
} from './resources';

const moduleCatalogs = import.meta.glob<Record<string, string>>(
  ['./locales/*/*.json', '!./locales/*/{common,app,auth,validation}.json'],
  { import: 'default' },
);

// Each module catalog is its own chunk, fetched by language and namespace.
const moduleCatalogBackend: BackendModule = {
  type: 'backend',
  init: () => undefined,
  read: (language, namespace, callback) => {
    const load = moduleCatalogs[`./locales/${language}/${namespace}.json`];

    if (!load)
      return callback(new Error(`No catalog ${language}/${namespace}`), false);

    load().then(
      (catalog) => callback(null, catalog),
      (error: Error) => callback(error, false),
    );
  },
};

const initializeI18n = (
  instance: i18n,
  language: Language,
  // i18next adds loaded bundles to this object, so each instance gets its own copy.
  resources: Resource = structuredClone(coreResources),
) => {
  void instance.use(moduleCatalogBackend).init({
    resources,
    partialBundledLanguages: true,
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

export const appI18n = initializeI18n(
  createInstance().use(initReactI18next),
  'vi',
);

/** An independent instance that starts with every catalog the app has loaded. */
export const createAppI18n = (language: Language = 'vi') =>
  initializeI18n(
    createInstance(),
    language,
    structuredClone(appI18n.store.data),
  );

/**
 * Loads module namespaces for the active language. Rejects when one failed, so the
 * route shows its error state instead of raw keys.
 */
export const loadNamespaces = async (
  namespaces: readonly ModuleNamespace[],
  instance: i18n = appI18n,
) => {
  await instance.loadNamespaces([...namespaces]);
  const missing = namespaces.filter((ns) => !instance.hasLoadedNamespace(ns));

  if (missing.length > 0)
    throw new Error(`Translations failed to load: ${missing.join(', ')}`);
};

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
    /* Use the default language. */
  }

  const language = detectLanguage(storage);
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
