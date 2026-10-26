const fs = require('node:fs');
const path = require('node:path');

const features = fs
  .readdirSync(path.join(__dirname, 'src/features'), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

// Application composition may use feature internals. Feature collaboration must
// use these read/control surfaces; all other cross-feature directions are closed.
const collaboration = {
  'audit:access': ['./permission-presentation.ts'],
  'access:properties': ['./access-reads.ts'],
  'users:access': [
    './onboarding.ts',
    './onboarding-contracts.ts',
    './user-directory.ts',
  ],
};

exports.architectureZones = [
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
