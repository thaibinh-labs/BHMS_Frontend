/**
 * Field rules shared by feature contracts. They mirror the backend's text rules, so
 * features wire them into Zod with their own messages instead of re-implementing them.
 */

/** No C0/C1 control characters. `multiline` still allows `\n` and `\r\n`. */
export const hasNoControlCharacters = (
  value: string,
  { multiline = false }: { multiline?: boolean } = {},
) =>
  Array.from(multiline ? value.replace(/\r?\n/g, '') : value).every(
    (character) => {
      const code = character.charCodeAt(0);

      return code > 31 && (code < 127 || code > 159);
    },
  );

/**
 * One `@` with non-empty local and domain parts, no whitespace: the backend rule.
 * `z.email()` is stricter (it rejects `a@localhost` and IDN domains), so it would block
 * values the server accepts.
 */
export const emailAddressPattern = /^[^\s@]+@[^\s@]+$/;

export const isEmailAddress = (value: string) =>
  emailAddressPattern.test(value);

/** Digits, spaces, `-`, `.`, `(`, `)` and a leading `+` only. */
export const hasPhoneCharacters = (value: string) =>
  /^\+?[\d\s\-.()]*$/.test(value);

export const phoneDigitCount = (value: string) =>
  value.replace(/\D/g, '').length;
