const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const { ESLint } = require('eslint');

const cwd = path.resolve(__dirname, '..');
const eslint = new ESLint({ cwd });
// Probes are virtual files. no-cycle reads the dependency graph from disk and
// crashes on a file that doesn't exist, and cycles aren't what these probes test.
const probeLint = new ESLint({
  cwd,
  overrideConfig: { rules: { 'import/no-cycle': 'off' } },
});

const cases = [
  [
    'i18n to features',
    'lib/i18n',
    '@/features/properties/api/properties',
    false,
  ],
  ['i18n to transport', 'lib/i18n', '@/lib/api-client', false],
  [
    'i18n metadata to shared language policy',
    'lib/i18n',
    '@/lib/i18n/language',
    true,
  ],
  [
    'Audit value presenter to Access permission presentation',
    'features/audit/lib',
    '@/features/access/permission-presentation',
    true,
  ],
  [
    'Audit to Access permission presentation',
    'features/audit/components',
    '@/features/access/permission-presentation',
    true,
  ],
  [
    'Audit to Access policy internals',
    'features/audit/components',
    '@/features/access/lib/access-policy',
    false,
  ],
  [
    'Property to Access internals (alias)',
    'features/properties/components',
    '@/features/access/components/permission-details',
    false,
  ],
  [
    'Property to Access internals (relative)',
    'features/properties/components',
    '../../access/components/permission-details',
    false,
  ],
  [
    'Users to Access reads',
    'features/users/components',
    '@/features/access/api/access',
    false,
  ],
  [
    'Users API to Access contract internals',
    'features/users/api',
    '@/features/access/api/access-contracts',
    false,
  ],
  [
    'Users to Access permission presentation (alias)',
    'features/users/components',
    '@/features/access/permission-presentation',
    true,
  ],
  [
    'Users to Access permission presentation (relative)',
    'features/users/components',
    '../../access/permission-presentation',
    true,
  ],
  [
    'Users to Property internals',
    'features/users/components',
    '@/features/properties/api/properties',
    false,
  ],
  [
    'Users to Property reads (alias)',
    'features/users/components',
    '@/features/properties/access-reads',
    true,
  ],
  [
    'Users to Property reads (relative)',
    'features/users/components',
    '../../properties/access-reads',
    true,
  ],
  [
    'Contracts to Tenant reads',
    'features/contracts/components',
    '@/features/tenants/tenant-reads',
    true,
  ],
  [
    'Contracts to Property Room reads',
    'features/contracts/components',
    '@/features/properties/room-reads',
    true,
  ],
  [
    'Invoices to Contract reads',
    'features/invoices/components',
    '@/features/contracts/contract-reads',
    true,
  ],
  [
    'Invoices to Billing period reads',
    'features/invoices/components',
    '@/features/billing/period-reads',
    true,
  ],
  [
    'Invoices to Billing internals',
    'features/invoices/components',
    '@/features/billing/api/periods',
    false,
  ],
  [
    'Invoices to Contract internals',
    'features/invoices/components',
    '@/features/contracts/api/contracts',
    false,
  ],
  [
    'Contracts to Invoices',
    'features/contracts/components',
    '@/features/invoices/api/invoices',
    false,
  ],
  [
    'Tenants to Contracts',
    'features/tenants/components',
    '@/features/contracts/lib/contract-labels',
    false,
  ],
  [
    'Properties to Contracts',
    'features/properties/rooms/components',
    '@/features/contracts/components/room-contract-history',
    false,
  ],
  [
    'Access to Property reads',
    'features/access/components',
    '@/features/properties/access-reads',
    false,
  ],
  [
    'Access to Users',
    'features/access/components',
    '@/features/users/api/users',
    false,
  ],
  [
    'Feature to application (alias)',
    'features/users/components',
    '@/app/users/user-workspace',
    false,
  ],
  [
    'Feature to application (relative)',
    'features/users/components',
    '../../../app/users/user-workspace',
    false,
  ],
  ['Shared states to app', 'components/states', '@/app/route-catalog', false],
  ['Shared config to app (relative)', 'config', '../app/route-catalog', false],
  [
    'Shared lib to features',
    'lib',
    '@/features/properties/access-reads',
    false,
  ],
  [
    'Shared hooks to features',
    'hooks',
    '@/features/access/permission-presentation',
    false,
  ],
  ['Shared utilities to app', 'utils', '@/app/route-catalog', false],
  [
    'Presentation to transport (alias)',
    'components/states',
    '@/lib/api-client',
    false,
  ],
  [
    'Presentation to transport (relative)',
    'components/states',
    '../../lib/api-client',
    false,
  ],
  [
    'Presentation to query coordinator',
    'components/states',
    '@/lib/react-query',
    false,
  ],
  [
    'Feature cannot bypass boundaries through test helpers',
    'features/users/components',
    '@/testing/test-utils',
    false,
  ],
  [
    'Shared code cannot bypass boundaries through test helpers',
    'components/states',
    '../../testing/test-utils',
    false,
  ],
  [
    'Application composes Access',
    'app',
    '@/features/access/authority-reads',
    true,
  ],
  [
    'Application composes Users',
    'app/users',
    '@/features/users/components/account-panel',
    true,
  ],
  [
    'Same-feature implementation',
    'features/users/components',
    '../api/users',
    true,
  ],
  [
    'Test composition',
    'features/users/components',
    '@/app/users/user-workspace',
    true,
    'boundary.test.tsx',
  ],
  [
    'Story composition',
    'components/layouts',
    '@/app/shell/app-shell',
    true,
    'boundary.stories.tsx',
  ],
  ['MSW/test composition', 'testing', '@/features/users/api/users', true],
  [
    'Shared cannot import Rooms',
    'features/properties/shared/hooks',
    '@/features/properties/rooms/hooks/use-room-form',
    false,
  ],
  [
    'Hierarchy cannot import Rooms',
    'features/properties/hierarchy/components',
    '@/features/properties/rooms/components/room-workspace',
    false,
  ],
  [
    'Rooms cannot import Structure',
    'features/properties/rooms/components',
    '@/features/properties/structure/components/property-structure-workspace',
    false,
  ],
  [
    'Navigation cannot import shared workflows',
    'features/properties/navigation',
    '@/features/properties/shared/hooks/use-property-command',
    false,
  ],
  [
    'API cannot import navigation',
    'features/properties/api',
    '@/features/properties/navigation/property-links',
    false,
  ],
  [
    'Structure composes Room editor',
    'features/properties/structure/components',
    '@/features/properties/rooms/components/room-form',
    true,
  ],
  [
    'Rooms compose nested Floor creation',
    'features/properties/rooms/components',
    '@/features/properties/hierarchy/components/floor-form',
    true,
  ],
  [
    'Hierarchy uses workspace links',
    'features/properties/hierarchy/components',
    '@/features/properties/shared/components/scope-workspace-links',
    true,
  ],
  [
    'Property composes Structure',
    'features/properties/property/components',
    '@/features/properties/structure/components/property-structure-workspace',
    true,
  ],
];

for (const [
  name,
  folder,
  source,
  allowed,
  filename = 'boundary-probe.tsx',
] of cases) {
  test(name, async () => {
    const [result] = await probeLint.lintText(`import '${source}';\n`, {
      filePath: path.join(cwd, 'src', folder, filename),
    });
    assert.equal(result.fatalErrorCount, 0, 'Probe must parse successfully');
    assert.equal(
      result.messages.filter((item) => item.ruleId === 'import/no-unresolved')
        .length,
      0,
      'Probe must resolve its real target',
    );
    const violations = result.messages.filter(
      (item) => item.ruleId === 'import/no-restricted-paths',
    );
    assert.equal(
      violations.length > 0,
      !allowed,
      JSON.stringify(result.messages),
    );
  });
}

for (const [name, folder, source, allowed, filename = 'boundary-probe.tsx'] of [
  [
    'Chart library from a feature',
    'features/contracts/components',
    'recharts',
    false,
  ],
  [
    'Chart library from shared display',
    'components/data-display',
    'recharts',
    false,
  ],
  ['Chart library subpath from app', 'app', 'recharts/types/util/types', false],
  [
    'Chart library from the chart wrappers',
    'components/charts',
    'recharts',
    true,
  ],
  [
    'Chart wrappers from a feature',
    'features/contracts/components',
    '@/components/charts',
    true,
  ],
]) {
  test(name, async () => {
    const [result] = await probeLint.lintText(
      `import '${source}';
`,
      {
        filePath: path.join(cwd, 'src', folder, filename),
      },
    );
    assert.equal(result.fatalErrorCount, 0, 'Probe must parse successfully');
    const violations = result.messages.filter(
      (item) => item.ruleId === 'no-restricted-imports',
    );
    assert.equal(
      violations.length > 0,
      !allowed,
      JSON.stringify(result.messages),
    );
  });
}

test('re-exports cannot bypass feature boundaries', async () => {
  const [result] = await probeLint.lintText(
    "export { accessApi } from '../../access/api/access';\n",
    {
      filePath: path.join(
        cwd,
        'src/features/properties/components/boundary-probe.ts',
      ),
    },
  );
  assert.ok(
    result.messages.some(
      (item) => item.ruleId === 'import/no-restricted-paths',
    ),
  );
});

for (const source of [
  '@/features/access/api/access',
  '../../access/api/access',
]) {
  test(`dynamic import cannot bypass boundaries: ${source}`, async () => {
    const [result] = await probeLint.lintText(`void import('${source}');\n`, {
      filePath: path.join(
        cwd,
        'src/features/properties/components/boundary-probe.ts',
      ),
    });
    assert.equal(result.fatalErrorCount, 0);
    assert.ok(
      result.messages.some(
        (item) => item.ruleId === 'import/no-restricted-paths',
      ),
    );
  });
}

test('lint rules keep unit tests, browser tests and production boundaries separate', async () => {
  const production = await eslint.calculateConfigForFile(
    path.join(
      cwd,
      'src/features/properties/property/components/property-list.tsx',
    ),
  );
  const unit = await eslint.calculateConfigForFile(
    path.join(cwd, 'src/lib/query-keys.test.ts'),
  );
  const browser = await eslint.calculateConfigForFile(
    path.join(cwd, 'e2e/hierarchy-workflows.spec.ts'),
  );

  const enabled = (rule) => rule && !['off', 0].includes(rule[0]);

  assert.ok(enabled(production.rules['import/no-restricted-paths']));
  assert.ok(enabled(production.rules['import/no-cycle']));
  assert.ok(!enabled(production.rules['vitest/expect-expect']));
  assert.ok(!enabled(production.rules['testing-library/no-await-sync-events']));
  assert.ok(enabled(unit.rules['vitest/expect-expect']));
  assert.ok(enabled(unit.rules['testing-library/no-await-sync-events']));
  assert.ok(enabled(browser.rules['playwright/no-focused-test']));
  assert.ok(!enabled(browser.rules['vitest/expect-expect']));
  assert.ok(!enabled(browser.rules['testing-library/no-await-sync-events']));
  assert.equal(
    await eslint.isPathIgnored(
      path.join(cwd, 'generators/component/index.cjs'),
    ),
    false,
  );
  assert.equal(
    await eslint.isPathIgnored(
      path.join(cwd, 'generators/component/component.tsx.hbs'),
    ),
    true,
  );
});

test('tooling typechecking includes maintained browser/configuration roots only', () => {
  const ts = require('typescript');
  const configPath = path.join(cwd, 'tsconfig.tooling.json');
  const source = ts.readConfigFile(configPath, ts.sys.readFile);
  assert.equal(source.error, undefined);
  const config = ts.parseJsonConfigFileContent(source.config, ts.sys, cwd);
  assert.equal(config.errors.length, 0, JSON.stringify(config.errors));
  const files = new Set(
    config.fileNames.map((file) =>
      path.relative(cwd, file).replaceAll('\\', '/'),
    ),
  );
  for (const required of [
    'e2e/mock-test.ts',
    'e2e/live/access.live.spec.ts',
    'e2e/storybook/pagination.spec.ts',
    'playwright.config.ts',
    'playwright.live.config.ts',
    'playwright.storybook.config.ts',
    'vite.config.ts',
    '.storybook/main.ts',
    '.storybook/preview.tsx',
  ])
    assert.ok(files.has(required), required);
  assert.ok(
    [...files].every(
      (file) =>
        !/^(node_modules|dist|storybook-static|test-results|playwright-report|blob-report|coverage|generators)\//.test(
          file,
        ),
    ),
  );
});
