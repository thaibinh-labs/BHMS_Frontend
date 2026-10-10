module.exports = {
  root: true,
  env: {
    node: true,
    es6: true,
  },
  parserOptions: { ecmaVersion: 'latest', sourceType: 'module' },
  ignorePatterns: [
    'node_modules/*',
    'public/mockServiceWorker.js',
    'generators/*',
  ],
  extends: ['eslint:recommended'],
  plugins: ['check-file'],
  overrides: [
    {
      files: ['src/**/*.ts', 'src/**/*.tsx'],
      excludedFiles: [
        'src/components/layouts/index.ts',
        'src/components/layouts/page-container.tsx',
        'src/components/layouts/layouts.test.tsx',
        'src/components/layouts/layouts.stories.tsx',
        'src/app/routes/app/users.tsx',
        'src/app/routes/app/module-entry.tsx',
        'src/app/routes/app/audit.tsx',
        'src/app/routes/app/administration-route.tsx',
        'src/features/access/components/access-common.tsx',
      ],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            paths: [
              {
                name: '@/components/layouts',
                importNames: ['PageContainer', 'PageContainerProps'],
                message:
                  'Use PageShell; PageContainer is a legacy migration adapter.',
              },
            ],
            patterns: [
              {
                group: ['**/page-container'],
                message:
                  'Use PageShell; new PageContainer consumers are prohibited.',
              },
            ],
          },
        ],
      },
    },
    {
      files: ['**/*.ts', '**/*.tsx'],
      parser: '@typescript-eslint/parser',
      settings: {
        react: { version: 'detect' },
        'import/resolver': {
          typescript: {},
        },
      },
      env: {
        browser: true,
        node: true,
        es6: true,
      },
      extends: [
        'eslint:recommended',
        'plugin:import/errors',
        'plugin:import/warnings',
        'plugin:import/typescript',
        'plugin:@typescript-eslint/recommended',
        'plugin:react/recommended',
        'plugin:react-hooks/recommended',
        'plugin:jsx-a11y/recommended',
        'plugin:prettier/recommended',
        'plugin:testing-library/react',
        'plugin:jest-dom/recommended',
        'plugin:tailwindcss/recommended',
        'plugin:vitest/legacy-recommended',
      ],
      rules: {
        'import/no-restricted-paths': [
          'error',
          {
            zones: [
              // Features are composed by the application; they do not depend on it.
              {
                target: './src/features',
                from: './src/app',
              },
              {
                target: './src/components/ui',
                from: [
                  './src/app',
                  './src/features',
                  './src/lib/api-client',
                  './src/lib/react-query',
                ],
              },
              {
                target: [
                  './src/components/layouts',
                  './src/components/states',
                  './src/components/data-display',
                ],
                from: [
                  './src/features',
                  './src/lib/api-client',
                  './src/lib/react-query',
                ],
              },
            ],
          },
        ],
        'import/no-cycle': 'error',
        // Working trees are used on Windows and Linux; line endings are not an
        // architectural concern and must not hide dependency-boundary failures.
        'linebreak-style': 'off',
        'react/prop-types': 'off',
        'import/order': [
          'error',
          {
            groups: [
              'builtin',
              'external',
              'internal',
              'parent',
              'sibling',
              'index',
              'object',
            ],
            'newlines-between': 'always',
            alphabetize: { order: 'asc', caseInsensitive: true },
          },
        ],
        'import/default': 'off',
        'import/no-named-as-default-member': 'off',
        'import/no-named-as-default': 'off',
        'react/react-in-jsx-scope': 'off',
        'jsx-a11y/anchor-is-valid': 'off',
        '@typescript-eslint/no-unused-vars': ['error'],
        '@typescript-eslint/explicit-function-return-type': ['off'],
        '@typescript-eslint/explicit-module-boundary-types': ['off'],
        '@typescript-eslint/no-empty-function': ['off'],
        '@typescript-eslint/no-explicit-any': ['off'],
        'prettier/prettier': ['error', {}, { usePrettierrc: true }],
        'check-file/filename-naming-convention': [
          'error',
          {
            '**/*.{ts,tsx}': 'KEBAB_CASE',
          },
          {
            ignoreMiddleExtensions: true,
          },
        ],
      },
    },
    {
      plugins: ['check-file'],
      files: ['src/**/!(__tests__)/*'],
      rules: {
        'check-file/folder-naming-convention': [
          'error',
          {
            '**/*': 'KEBAB_CASE',
          },
        ],
      },
    },
  ],
};
