import { afterEach, expect, test } from 'vitest';

import { tokenStore } from './token-store';

afterEach(() => tokenStore.clear());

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
