const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../dist');

assert.ok(
  fs.existsSync(path.join(root, 'index.html')),
  'Build the application first.',
);

const csp = fs
  .readFileSync(path.join(root, 'index.html'), 'utf8')
  .match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1];

assert.ok(csp, 'index.html needs a Content Security Policy.');
assert.match(csp, /script-src 'self'(;|$)/, 'Only own scripts may run.');

const files = fs
  .readdirSync(root, { recursive: true })
  .filter((file) => fs.statSync(path.join(root, file)).isFile());

for (const file of files) {
  assert.doesNotMatch(
    file,
    /mockServiceWorker|browser-|access-fixtures|fixture-actors/,
  );

  if (/\.(?:js|html)$/.test(file)) {
    assert.doesNotMatch(
      fs.readFileSync(path.join(root, file), 'utf8'),
      /owner@local|manager@local|cashier@local|Mock Service Worker|setupWorker|mockServiceWorker|Mock data \/ development only/,
      `Development mock content in ${file}`,
    );
  }
}

console.log(`Production artifact checks passed (${files.length} files).`);
