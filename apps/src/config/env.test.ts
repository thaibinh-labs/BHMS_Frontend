// @vitest-environment node
import { parseEnv } from './env';

describe('parseEnv', () => {
  it('accepts an absolute API URL', () => {
    expect(parseEnv({ API_URL: 'https://api.example.test' }).API_URL).toBe(
      'https://api.example.test',
    );
  });

  it('rejects an API URL that is not a URL', () => {
    expect(() => parseEnv({ API_URL: 'localhost:7296' })).toThrow(/API_URL/);
  });

  it('rejects a missing API URL', () => {
    expect(() => parseEnv({})).toThrow(/API_URL/);
  });
});
