import enAccess from './locales/en/access.json';
import enApp from './locales/en/app.json';
import enAudit from './locales/en/audit.json';
import enAuth from './locales/en/auth.json';
import enCommon from './locales/en/common.json';
import enContracts from './locales/en/contracts.json';
import enProperties from './locales/en/properties.json';
import enTenants from './locales/en/tenants.json';
import enUsers from './locales/en/users.json';
import enValidation from './locales/en/validation.json';
import viAccess from './locales/vi/access.json';
import viApp from './locales/vi/app.json';
import viAudit from './locales/vi/audit.json';
import viAuth from './locales/vi/auth.json';
import viCommon from './locales/vi/common.json';
import viContracts from './locales/vi/contracts.json';
import viProperties from './locales/vi/properties.json';
import viTenants from './locales/vi/tenants.json';
import viUsers from './locales/vi/users.json';
import viValidation from './locales/vi/validation.json';

export const resources = {
  vi: {
    common: viCommon,
    app: viApp,
    auth: viAuth,
    validation: viValidation,
    properties: viProperties,
    tenants: viTenants,
    contracts: viContracts,
    users: viUsers,
    access: viAccess,
    audit: viAudit,
  },
  en: {
    common: enCommon,
    app: enApp,
    auth: enAuth,
    validation: enValidation,
    properties: enProperties,
    tenants: enTenants,
    contracts: enContracts,
    users: enUsers,
    access: enAccess,
    audit: enAudit,
  },
} as const;

export type Namespace = keyof typeof resources.vi;
export type MessageKey = {
  [N in Namespace]: `${N}:${Extract<keyof (typeof resources.vi)[N], string>}`;
}[Namespace];
export type MessageValues = Record<string, string | number>;
export type Translate = (key: MessageKey, values?: MessageValues) => string;
