const assert = require('node:assert/strict');
const fs = require('node:fs');
const { createRequire } = require('node:module');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { ESLint } = require('eslint');
const ts = require('typescript');

const appRoot = path.resolve(__dirname, '..');

const withTemporaryWorkspace = async (run) => {
  const root = fs.mkdtempSync(
    path.join(os.tmpdir(), 'bhms-component-generator-'),
  );
  const previousDirectory = process.cwd();
  const dependencyLink = path.join(root, 'node_modules');

  try {
    // Reproduce source configuration, including path-sensitive boundary rules.
    for (const filename of [
      'package.json',
      '.eslintrc.cjs',
      'architecture-boundaries.cjs',
      '.prettierrc',
      'tsconfig.json',
    ])
      fs.copyFileSync(path.join(appRoot, filename), path.join(root, filename));
    fs.symlinkSync(
      path.join(appRoot, 'node_modules'),
      dependencyLink,
      process.platform === 'win32' ? 'junction' : 'dir',
    );
    process.chdir(root);
    await run(root);
  } finally {
    process.chdir(previousDirectory);
    // Never recurse through the dependency link or outside our own temp directory.
    assert.equal(path.dirname(root), path.resolve(os.tmpdir()));
    assert.ok(path.basename(root).startsWith('bhms-component-generator-'));

    if (fs.existsSync(dependencyLink)) {
      assert.ok(fs.lstatSync(dependencyLink).isSymbolicLink());
      fs.unlinkSync(dependencyLink);
    }

    fs.rmSync(root, { recursive: true, force: true });
  }
};

const check = async () => {
  // Resolve the engine through our declared Plop dependency, not a hoisted package.
  const plopRequire = createRequire(require.resolve('plop'));
  const { default: nodePlop } = await import(
    pathToFileURL(plopRequire.resolve('node-plop')).href
  );
  let successRoot;
  await withTemporaryWorkspace(async (root) => {
    successRoot = root;
    const plop = await nodePlop(path.join(appRoot, 'plopfile.cjs'), {
      destBasePath: root,
    });
    const generator = plop.getGenerator('component');
    const cases = [
      { name: 'sample-card', feature: 'components', folder: 'ui' },
      { name: 'sample-feature-component-with-a-long-name', feature: 'users' },
      { name: 'fallback-panel', folder: 'data-display' },
    ];
    const files = [];

    for (const answers of cases) {
      const generated = await generator.runActions(answers);
      assert.deepEqual(generated.failures, [], 'Generator actions failed.');
      assert.equal(generated.changes.length, 3);
      const name = plop.renderString('{{kebabCase name}}', answers);
      const folder =
        !answers.feature || answers.feature === 'components'
          ? path.join('src/components', answers.folder, name)
          : path.join('src/features', answers.feature, 'components', name);

      for (const filename of [
        'index.ts',
        `${name}.tsx`,
        `${name}.stories.tsx`,
      ]) {
        const file = path.join(root, folder, filename);
        assert.ok(fs.existsSync(file), `Missing generated file: ${file}`);
        files.push(file);
      }
    }

    const original = fs.readFileSync(files[0], 'utf8');
    const duplicate = await generator.runActions(cases[0]);
    assert.ok(
      duplicate.failures.length > 0,
      'Existing files must not be overwritten.',
    );
    assert.equal(fs.readFileSync(files[0], 'utf8'), original);

    // Mirror all feature zones only after loading the generator from another cwd.
    for (const entry of fs.readdirSync(path.join(appRoot, 'src/features'), {
      withFileTypes: true,
    }))
      if (entry.isDirectory())
        fs.mkdirSync(path.join(root, 'src/features', entry.name), {
          recursive: true,
        });

    const eslint = new ESLint({
      cwd: root,
      overrideConfigFile: path.join(root, '.eslintrc.cjs'),
      resolvePluginsRelativeTo: appRoot,
      ignore: false,
    });
    const config = await eslint.calculateConfigForFile(files[1]);
    assert.ok(
      [2, 'error'].includes(
        config.rules['@typescript-eslint/no-unused-vars'][0],
      ),
    );
    const results = await eslint.lintFiles(files);
    const failures = results.filter(
      (result) => result.errorCount || result.warningCount,
    );
    const formatter = await eslint.loadFormatter('stylish');
    assert.equal(failures.length, 0, formatter.format(failures));

    const configuration = ts.readConfigFile(
      path.join(root, 'tsconfig.json'),
      ts.sys.readFile,
    );
    assert.equal(configuration.error, undefined);
    const parsed = ts.convertCompilerOptionsFromJson(
      configuration.config.compilerOptions,
      root,
    );
    assert.deepEqual(parsed.errors, []);
    const program = ts.createProgram(files, parsed.options);
    const diagnostics = ts.getPreEmitDiagnostics(program);
    assert.equal(
      diagnostics.length,
      0,
      ts.formatDiagnosticsWithColorAndContext(diagnostics, {
        getCurrentDirectory: () => root,
        getCanonicalFileName: (file) => file,
        getNewLine: () => '\n',
      }),
    );
  });
  assert.equal(
    fs.existsSync(successRoot),
    false,
    'Successful output was not cleaned.',
  );

  let failureRoot;
  await assert.rejects(
    withTemporaryWorkspace(async (root) => {
      failureRoot = root;
      fs.writeFileSync(path.join(root, 'cleanup-probe.txt'), 'temporary');
      throw new Error('Expected cleanup probe');
    }),
    /Expected cleanup probe/,
  );
  assert.equal(
    fs.existsSync(failureRoot),
    false,
    'Failed output was not cleaned.',
  );
  console.log(
    'Generator checks passed: 9 files, shared/feature/fallback destinations, lint, types, overwrite protection, and cleanup.',
  );
};

check().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
