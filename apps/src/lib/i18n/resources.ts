import enApp from './locales/en/app.json';
import enAuth from './locales/en/auth.json';
import enCommon from './locales/en/common.json';
import enValidation from './locales/en/validation.json';
import type access from './locales/vi/access.json';
import viApp from './locales/vi/app.json';
import type audit from './locales/vi/audit.json';
import viAuth from './locales/vi/auth.json';
import type billing from './locales/vi/billing.json';
import viCommon from './locales/vi/common.json';
import type contracts from './locales/vi/contracts.json';
import type invoices from './locales/vi/invoices.json';
import type properties from './locales/vi/properties.json';
import type reports from './locales/vi/reports.json';
import type tenants from './locales/vi/tenants.json';
import type users from './locales/vi/users.json';
import viValidation from './locales/vi/validation.json';

/** Namespaces the app shell needs; they ship in the entry chunk. */
export const coreResources = {
  vi: { common: viCommon, app: viApp, auth: viAuth, validation: viValidation },
  en: { common: enCommon, app: enApp, auth: enAuth, validation: enValidation },
} as const;

/** Module namespaces load with the routes that use them. */
export const moduleNamespaces = [
  'properties',
  'tenants',
  'contracts',
  'billing',
  'invoices',
  'users',
  'access',
  'audit',
  'reports',
] as const;
export type ModuleNamespace = (typeof moduleNamespaces)[number];

export type Catalogs = (typeof coreResources)['vi'] & {
  properties: typeof properties;
  tenants: typeof tenants;
  contracts: typeof contracts;
  billing: typeof billing;
  invoices: typeof invoices;
  users: typeof users;
  access: typeof access;
  audit: typeof audit;
  reports: typeof reports;
};

export type Namespace = keyof Catalogs;
export type MessageKey = {
  [N in Namespace]: `${N}:${Extract<keyof Catalogs[N], string>}`;
}[Namespace];
export type MessageValues = Record<string, string | number>;
export type Translate = (key: MessageKey, values?: MessageValues) => string;
