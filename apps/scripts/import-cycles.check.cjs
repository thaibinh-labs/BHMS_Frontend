// Replaces ESLint's import/no-cycle, which took about 90% of the lint time.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const appRoot = path.resolve(__dirname, '..');

const readConfig = (root, name) =>
  ts.parseJsonConfigFileContent(
    ts.readConfigFile(path.join(root, name), ts.sys.readFile).config,
    ts.sys,
    root,
  );

// Type-only imports and exports are erased at build time, so they can't form a cycle.
const isTypeOnly = (node) => {
  if (ts.isExportDeclaration(node)) {
    const named = node.exportClause?.elements;

    return node.isTypeOnly || !!named?.every((element) => element.isTypeOnly);
  }

  const clause = node.importClause;
  const named = clause?.namedBindings?.elements;

  return (
    !!clause?.isTypeOnly ||
    (!clause?.name && !!named?.length && named.every((e) => e.isTypeOnly))
  );
};

const valueImports = (file) => {
  const specifiers = [];

  const visit = (node) => {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      !isTypeOnly(node)
    ) {
      specifiers.push(node.moduleSpecifier.text);
    } else if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      ts.isStringLiteralLike(node.arguments[0])
    ) {
      specifiers.push(node.arguments[0].text);
    }

    ts.forEachChild(node, visit);
  };

  visit(
    ts.createSourceFile(
      file,
      fs.readFileSync(file, 'utf8'),
      ts.ScriptTarget.Latest,
    ),
  );

  return specifiers;
};

const findCycles = (roots, options) => {
  const cycles = [];
  const done = new Set();
  const stack = [];

  const visit = (file) => {
    if (stack.includes(file)) {
      cycles.push([...stack.slice(stack.indexOf(file)), file]);

      return;
    }

    if (done.has(file)) return;

    stack.push(file);

    for (const specifier of valueImports(file)) {
      const { resolvedModule } = ts.resolveModuleName(
        specifier,
        file,
        options,
        ts.sys,
      );

      if (
        resolvedModule &&
        !resolvedModule.isExternalLibraryImport &&
        /(?<!\.d)\.[cm]?[jt]sx?$/.test(resolvedModule.resolvedFileName)
      ) {
        visit(path.resolve(resolvedModule.resolvedFileName));
      }
    }

    stack.pop();
    done.add(file);
  };

  roots.forEach((root) => visit(path.resolve(root)));

  return cycles;
};

test('a value import cycle is reported and a type-only one is not', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'import-cycles-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const write = (name, source) =>
    fs.writeFileSync(path.join(dir, name), source);

  write('a.ts', "import { b } from './b';\nexport const a = b;\n");
  write('b.ts', "export * from './c';\nexport const b = 1;\n");
  write('c.ts', "export const load = () => import('./a');\n");
  write('d.ts', "import type { E } from './e';\nexport type D = E;\n");
  write('e.ts', "import { type D } from './d';\nexport type E = D;\n");

  const cycles = findCycles(
    ['a.ts', 'd.ts'].map((name) => path.join(dir, name)),
    { moduleResolution: ts.ModuleResolutionKind.Bundler },
  );

  assert.deepEqual(
    cycles.map((cycle) => cycle.map((file) => path.basename(file))),
    [['a.ts', 'b.ts', 'c.ts', 'a.ts']],
  );
});

test('the application has no import cycles', () => {
  const app = readConfig(appRoot, 'tsconfig.json');
  const tooling = readConfig(appRoot, 'tsconfig.tooling.json');
  const cycles = findCycles(
    [...app.fileNames, ...tooling.fileNames],
    app.options,
  );

  assert.equal(
    cycles.length,
    0,
    cycles
      .map((cycle) =>
        cycle.map((file) => path.relative(appRoot, file)).join(' -> '),
      )
      .join('\n'),
  );
});
