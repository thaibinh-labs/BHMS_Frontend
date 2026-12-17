// @vitest-environment node
import {
  hasNoControlCharacters,
  hasPhoneCharacters,
  isEmailAddress,
  phoneDigitCount,
} from './validation-rules';

test('control characters are rejected; multiline allows only line breaks', () => {
  expect(hasNoControlCharacters('Nguyễn Văn An')).toBe(true);
  expect(hasNoControlCharacters('a\tb')).toBe(false);
  expect(hasNoControlCharacters('a\u0085b')).toBe(false);
  expect(hasNoControlCharacters('a\nb')).toBe(false);
  expect(hasNoControlCharacters('a\r\nb', { multiline: true })).toBe(true);
  expect(hasNoControlCharacters('a\n\tb', { multiline: true })).toBe(false);
});

test('email follows the backend rule, looser than z.email()', () => {
  for (const value of [
    'a@b',
    'a@localhost',
    'an.nguyen@công-ty.vn',
    'a+b@x.io',
  ])
    expect(isEmailAddress(value)).toBe(true);
  for (const value of ['a', '@b', 'a@', 'a b@c', 'a@b@c'])
    expect(isEmailAddress(value)).toBe(false);
});

test('phone allows a leading + and needs at least 3 digits', () => {
  expect(hasPhoneCharacters('+84 (90) 123-45.67')).toBe(true);
  expect(hasPhoneCharacters('090+1234')).toBe(false);
  expect(phoneDigitCount('1-2')).toBe(2);
  expect(hasPhoneCharacters('090 x')).toBe(false);
});
