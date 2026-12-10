const fs = require('node:fs');
const path = require('node:path');

const features = fs
  .readdirSync(path.join(__dirname, 'src/features'), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

// Application composition may use feature internals. Feature collaboration must
// use these read/control surfaces; all other cross-feature directions are closed.
// Dependencies follow the backend module order, Properties <- Tenants <- Contracts <- Billing <- Invoices:
// a module never imports one that comes after it.
const collaboration = {
  'audit:access': ['./permission-presentation.ts'],
  'users:properties': ['./access-reads.ts'],
  'contracts:tenants': ['./tenant-reads.ts'],
  'contracts:properties': ['./room-reads.ts'],
  'billing:properties': ['./room-reads.ts'],
  'invoices:contracts': ['./contract-reads.ts'],
  'invoices:billing': ['./period-reads.ts'],
  'users:access': ['./permission-presentation.ts'],
};

// Properties workflow layers are intentionally one-way. Navigation and API are leaves.
const propertyLayers = [
  'api',
  'navigation',
  'shared',
  'hierarchy',
  'rooms',
  'structure',
  'property',
];

const propertyZones = propertyLayers.flatMap((consumer, index) =>
  propertyLayers.slice(index + 1).map((provider) => ({
    target: `./src/features/properties/${consumer}`,
    from: `./src/features/properties/${provider}`,
    message:
      'Compose Properties workflows in a higher layer; keep lower modules independent.',
  })),
);

exports.architectureZones = [
  ...propertyZones,
  {
    target: './src/lib/i18n',
    from: [
      './src/app',
      './src/features',
      './src/lib/api-client.ts',
      './src/lib/react-query.ts',
      './src/lib/session',
    ],
  },
  { target: './src/features', from: './src/app' },
  {
    target: [
      './src/components',
      './src/config',
      './src/hooks',
      './src/lib',
      './src/utils',
    ],
    from: ['./src/app', './src/features'],
  },
  {
    target: './src/components',
    from: ['./src/lib/api-client.ts', './src/lib/react-query.ts'],
  },
  {
    target: [
      './src/features',
      './src/components',
      './src/config',
      './src/hooks',
      './src/lib',
      './src/utils',
    ],
    from: './src/testing',
  },
  ...features.flatMap((consumer) =>
    features
      .filter((provider) => provider !== consumer)
      .map((provider) => ({
        target: `./src/features/${consumer}`,
        from: `./src/features/${provider}`,
        except: collaboration[`${consumer}:${provider}`] ?? [],
        message: 'Use the approved collaboration surface or compose in app.',
      })),
  ),
];

// Charts go through the wrappers in components/charts, so the library can be replaced in one
// place (ADR-009). eslint.config.cjs applies this to every file outside that folder.
exports.chartLibraryImport = {
  group: ['recharts', 'recharts/**'],
  message:
    'Import chart components from @/components/charts. Only that folder may import recharts.',
};
