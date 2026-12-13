const js = require('@eslint/js');
const vitest = require('@vitest/eslint-plugin');
const { defineConfig, globalIgnores } = require('eslint/config');
const checkFile = require('eslint-plugin-check-file');
const importPlugin = require('eslint-plugin-import');
const jestDom = require('eslint-plugin-jest-dom');
const jsxA11y = require('eslint-plugin-jsx-a11y');
const playwright = require('eslint-plugin-playwright');
const prettierRecommended = require('eslint-plugin-prettier/recommended');
const react = require('eslint-plugin-react');
const reactHooks = require('eslint-plugin-react-hooks');
const tailwind = require('eslint-plugin-tailwindcss');
const testingLibrary = require('eslint-plugin-testing-library');
const globals = require('globals');
const tseslint = require('typescript-eslint');

const {
  architectureZones,
  chartLibraryImport,
} = require('./architecture-boundaries.cjs');

const legacyImportPaths = [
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
];
const legacyImportPatterns = [
  {
    group: ['**/page-container', '**/section-card', '**/breadcrumb4'],
    message: 'Legacy presentation adapters have been removed.',
  },
];

module.exports = defineConfig([
  // Also covers the .gitignore entries the v8 scripts passed via --ignore-path.
  globalIgnores([
    'public/mockServiceWorker.js',
    'generators/**/*.hbs',
    'dist/**',
    'storybook-static/**',
    'test-results/**',
    'playwright-report/**',
    'blob-report/**',
    'coverage/**',
    'playwright/.cache/**',
    'e2e/.auth/**',
  ]),
  {
    extends: [js.configs.recommended],
    plugins: { 'check-file': checkFile },
    languageOptions: {
      ecmaVersion: 'latest',
      globals: { ...globals.node },
    },
    rules: {
      'padding-line-between-statements': [
        'error',
        { blankLine: 'always', prev: '*', next: 'return' },
        { blankLine: 'always', prev: '*', next: 'block-like' },
        { blankLine: 'always', prev: 'block-like', next: '*' },
      ],
    },
  },
  {
    files: ['src/**/*.ts', 'src/**/*.tsx'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: legacyImportPaths,
          patterns: [...legacyImportPatterns, chartLibraryImport],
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
        // Deprecated in Zod 4.
        {
          selector: 'Identifier[name=/^(ZodTypeAny|ZodSchema)$/]',
          message: 'ZodTypeAny and ZodSchema are deprecated. Use z.ZodType.',
        },
      ],
    },
  },
  {
    // The one place that may import the chart library.
    files: ['src/components/charts/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        { paths: legacyImportPaths, patterns: legacyImportPatterns },
      ],
    },
  },
  {
    files: ['**/*.ts', '**/*.tsx'],
    extends: [
      importPlugin.flatConfigs.recommended,
      importPlugin.flatConfigs.typescript,
      tseslint.configs.recommended,
      react.configs.flat.recommended,
      reactHooks.configs['recommended-latest'],
      jsxA11y.flatConfigs.recommended,
      prettierRecommended,
      tailwind.configs['flat/recommended'],
    ],
    settings: {
      react: { version: 'detect' },
      'import/resolver': {
        typescript: {},
      },
    },
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
    rules: {
      'import/no-restricted-paths': [
        'error',
        { basePath: __dirname, zones: architectureZones },
      ],
      // Cycles are checked by `yarn check-cycles`; import/no-cycle is too slow.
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
      testingLibrary.configs['flat/react'],
      jestDom.configs['flat/recommended'],
      vitest.configs.recommended,
    ],
    rules: {
      // New in @vitest/eslint-plugin's recommended set (not in the v0.5 legacy
      // set). Its 45 hits are table-driven tests and Zod result narrowing.
      'vitest/no-conditional-expect': 'off',
      // It requires toHaveBeenCalledExactlyOnceWith, added in Vitest 3;
      // this app is on Vitest 2.
      'vitest/prefer-called-exactly-once-with': 'off',
    },
  },
  {
    files: ['e2e/**'],
    extends: [playwright.configs['flat/recommended']],
    rules: {
      // Playwright fixtures call their `use` callback; it is not React's `use`.
      'react-hooks/rules-of-hooks': 'off',
      // Tags come from smokeAt(), which this rule cannot evaluate statically.
      'playwright/valid-test-tags': 'off',
      // Live suites skip themselves, with a reason, when their dataset isn't configured.
      'playwright/no-skipped-test': ['warn', { allowConditional: true }],
    },
  },
  {
    files: ['*.cjs', 'scripts/**/*.cjs', 'generators/**/*.cjs'],
    extends: [prettierRecommended],
  },
]);
