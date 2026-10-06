import { afterEach, expect, test } from 'vitest';

import { normalizeBearerTokens, tokenStore } from './token-store';

afterEach(() => tokenStore.clear());

const response = {
  accessToken: 'access-token',
  refreshToken: 'refresh-token',
  expiresIn: 3600,
};

test.each([undefined, null, 'Bearer'])(
  'normalizes tokenType %s',
  (tokenType) => {
    const tokens = normalizeBearerTokens({
      ...response,
      tokenType,
      expiresIn: '3600',
    });
    tokenStore.write(tokens);
    expect(tokenStore.read()).toEqual({ ...response, tokenType: 'Bearer' });
  },
);

test.each([
  { tokenType: 'Basic' },
  { tokenType: '' },
  { accessToken: '' },
  { refreshToken: ' ' },
  { expiresIn: '3.5' },
  { expiresIn: '1e3' },
  { expiresIn: ' 3600 ' },
  { expiresIn: 0 },
  { expiresIn: -1 },
  { expiresIn: Infinity },
  { expiresIn: NaN },
  { expiresIn: '9007199254740993' },
])('rejects malformed token fields %j', (fields) => {
  expect(() => normalizeBearerTokens({ ...response, ...fields })).toThrow(
    'Invalid bearer token response.',
  );
  expect(tokenStore.read()).toBeNull();
});

test.each([null, undefined, {}, 'tokens'])(
  'rejects incomplete token payloads %j',
  (value) => {
    expect(() => normalizeBearerTokens(value)).toThrow(
      'Invalid bearer token response.',
    );
  },
);

test('discards stored credentials with an unsupported token type', () => {
  window.sessionStorage.setItem(
    'bhms.auth.tokens.v1',
    JSON.stringify({ ...response, tokenType: 'Basic' }),
  );
  expect(tokenStore.read()).toBeNull();
  expect(window.sessionStorage.getItem('bhms.auth.tokens.v1')).toBeNull();
});

test('persists a valid bearer response in session storage', () => {
  tokenStore.write({
    accessToken: 'access-token',
    refreshToken: 'refresh-token',
    tokenType: 'Bearer',
    expiresIn: 3600,
  });

  expect(tokenStore.read()).toEqual({
    accessToken: 'access-token',
    refreshToken: 'refresh-token',
    tokenType: 'Bearer',
    expiresIn: 3600,
  });
});

test('clears malformed stored credentials before use', () => {
  window.sessionStorage.setItem('bhms.auth.tokens.v1', '{not-json');

  expect(tokenStore.read()).toBeNull();
  expect(window.sessionStorage.getItem('bhms.auth.tokens.v1')).toBeNull();
});
