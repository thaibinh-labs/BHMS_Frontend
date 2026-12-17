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
assert.doesNotMatch(csp, /rsms\.me/, 'Fonts are self-hosted.');
assert.doesNotMatch(
  fs.readFileSync(path.join(root, 'index.html'), 'utf8'),
  /(?:src|href)="https?:\/\//,
  'index.html must not load third-party resources.',
);

// Render serves the headers from render.yaml, so it must not drift from the meta CSP.
const blueprint = fs.readFileSync(
  path.resolve(__dirname, '../../render.yaml'),
  'utf8',
);
const header = (name) =>
  blueprint.match(new RegExp(`name: ${name}\\s+value: "?([^"\\r\\n]+)`))?.[1] ??
  '';
const apiOrigin = (policy) => policy.match(/connect-src 'self' ([^;]+)/)?.[1];
const headerCsp = header('Content-Security-Policy');
assert.equal(
  headerCsp.replace(apiOrigin(headerCsp), apiOrigin(csp)),
  `${csp}; frame-ancestors 'none'`,
  'The render.yaml CSP must match the meta CSP and forbid framing.',
);
assert.equal(header('Referrer-Policy'), 'strict-origin-when-cross-origin');
assert.ok(
  !fs.existsSync(path.join(root, '_redirects')),
  'Remove the Netlify _redirects file; render.yaml handles navigation.',
);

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
