const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const { ESLint } = require('eslint');

const cwd = path.resolve(__dirname, '..');
const eslint = new ESLint({ cwd });
const cases = [
  ['Property to Access internals (alias)', 'features/properties/components', '@/features/access/components/access-common', false],
  ['Property to Access internals (relative)', 'features/properties/components', '../../access/components/access-common', false],
  ['Property to onboarding surface', 'features/properties/components', '@/features/access/onboarding', false],
  ['Users to Access commands', 'features/users/components', '@/features/access/api/access', false],
  ['Users to Access controls', 'features/users/components', '@/features/access/components/property-picker', false],
  ['Users to onboarding (alias)', 'features/users/components', '@/features/access/onboarding', true],
  ['Users to onboarding (relative)', 'features/users/components', '../../access/onboarding', true],
  ['Access to Property internals (alias)', 'features/access/components', '@/features/properties/api/properties', false],
  ['Access to Property internals (relative)', 'features/access/components', '../../properties/api/properties', false],
  ['Access to Property reads (alias)', 'features/access/components', '@/features/properties/access-reads', true],
  ['Access to Property reads (relative)', 'features/access/components', '../../properties/access-reads', true],
  ['Access to Users', 'features/access/components', '@/features/users/api/users', false],
  ['Feature to application (alias)', 'features/users/components', '@/app/users/user-workspace', false],
  ['Feature to application (relative)', 'features/users/components', '../../../app/users/user-workspace', false],
  ['Shared states to app', 'components/states', '@/app/route-catalog', false],
  ['Shared config to app (relative)', 'config', '../app/route-catalog', false],
  ['Shared lib to features', 'lib', '@/features/properties/access-reads', false],
  ['Shared hooks to features', 'hooks', '@/features/access/onboarding', false],
  ['Shared utilities to app', 'utils', '@/app/route-catalog', false],
  ['Presentation to transport (alias)', 'components/states', '@/lib/api-client', false],
  ['Presentation to transport (relative)', 'components/states', '../../lib/api-client', false],
  ['Presentation to query coordinator', 'components/states', '@/lib/react-query', false],
  ['Feature cannot bypass boundaries through test helpers', 'features/users/components', '@/testing/test-utils', false],
  ['Shared code cannot bypass boundaries through test helpers', 'components/states', '../../testing/test-utils', false],
  ['Application composes Access', 'app/users', '@/features/access/components/user-editor', true],
  ['Application composes Users', 'app/users', '@/features/users/components/account-panel', true],
  ['Same-feature implementation', 'features/users/components', '../api/users', true],
  ['Test composition', 'features/users/components', '@/app/users/user-workspace', true, 'boundary.test.tsx'],
  ['Story composition', 'components/layouts', '@/app/shell/app-shell', true, 'boundary.stories.tsx'],
  ['MSW/test composition', 'testing', '@/features/users/api/users', true],
];

for (const [name, folder, source, allowed, filename = 'boundary-probe.tsx'] of cases) {
  test(name, async () => {
    const [result] = await eslint.lintText(`import '${source}';\n`, {
      filePath: path.join(cwd, 'src', folder, filename),
    });
    assert.equal(result.fatalErrorCount, 0, 'Probe must parse successfully');
    assert.equal(result.messages.filter((item) => item.ruleId === 'import/no-unresolved').length, 0, 'Probe must resolve its real target');
    const violations = result.messages.filter((item) => item.ruleId === 'import/no-restricted-paths');
    assert.equal(violations.length > 0, !allowed, JSON.stringify(result.messages));
  });
}

test('re-exports cannot bypass feature boundaries', async () => {
  const [result] = await eslint.lintText(
    "export { accessApi } from '../../access/api/access';\n",
    { filePath: path.join(cwd, 'src/features/properties/components/boundary-probe.ts') },
  );
  assert.ok(result.messages.some((item) => item.ruleId === 'import/no-restricted-paths'));
});

for (const source of ['@/features/access/api/access', '../../access/api/access']) {
  test(`dynamic import cannot bypass boundaries: ${source}`, async () => {
    const [result] = await eslint.lintText(`void import('${source}');\n`, {
      filePath: path.join(cwd, 'src/features/properties/components/boundary-probe.ts'),
    });
    assert.equal(result.fatalErrorCount, 0);
    assert.ok(result.messages.some((item) => item.ruleId === 'import/no-restricted-paths'));
  });
}
