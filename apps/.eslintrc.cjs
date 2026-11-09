const { architectureZones } = require('./architecture-boundaries.cjs');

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
    'generators/**/*.hbs',
    'dist/**',
    'storybook-static/**',
    'test-results/**',
    'playwright-report/**',
    'blob-report/**',
    'coverage/**',
  ],
  extends: ['eslint:recommended'],
  plugins: ['check-file'],
  rules: {
    'padding-line-between-statements': [
      'error',
      { blankLine: 'always', prev: '*', next: 'return' },
      { blankLine: 'always', prev: '*', next: 'block-like' },
      { blankLine: 'always', prev: 'block-like', next: '*' },
    ],
  },
  overrides: [
    {
      files: ['src/**/*.ts', 'src/**/*.tsx'],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            paths: [
              {
                name: '@/components/layouts',
                importNames: [
                  'PageContainer',
                  'PageContainerProps',
                  'SectionCard',
                  'Breadcrumb4',
                ],
                message:
                  'Use the supported PageShell, PageBreadcrumb, and page-content primitives.',
              },
            ],
            patterns: [
              {
                group: [
                  '**/page-container',
                  '**/section-card',
                  '**/breadcrumb4',
                ],
                message: 'Legacy presentation adapters have been removed.',
              },
            ],
          },
        ],
        // Joined fragments fix the English word order; translators need whole sentences.
        'no-restricted-syntax': [
          'error',
          {
            selector:
              "BinaryExpression[operator='+'] > CallExpression[callee.name='t']",
            message:
              "Don't join translated text with +. Put the value in the message: t('ns:key', { v0 }) or <Trans>.",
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
        'plugin:tailwindcss/recommended',
      ],
      rules: {
        'import/no-restricted-paths': [
          'error',
          { basePath: __dirname, zones: architectureZones },
        ],
        'import/no-cycle': 'error',
        'import/newline-after-import': ['error', { count: 1 }],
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
    {
      // Tests, stories, and MSW fixtures explicitly compose layers for verification.
      files: [
        'src/**/*.test.ts',
        'src/**/*.test.tsx',
        'src/**/*.stories.ts',
        'src/**/*.stories.tsx',
        'src/**/__tests__/**',
        'src/testing/**',
      ],
      rules: { 'import/no-restricted-paths': 'off' },
    },
    {
      files: [
        'src/**/*.test.ts',
        'src/**/*.test.tsx',
        'src/**/__tests__/**',
        'src/testing/**/*.ts',
        'src/testing/**/*.tsx',
      ],
      extends: [
        'plugin:testing-library/react',
        'plugin:jest-dom/recommended',
        'plugin:vitest/legacy-recommended',
      ],
    },
    {
      files: ['*.cjs', 'scripts/**/*.cjs', 'generators/**/*.cjs'],
      extends: ['plugin:prettier/recommended'],
    },
  ],
};
