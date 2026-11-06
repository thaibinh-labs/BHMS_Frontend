import type { MessageKey } from './resources';

export const validationIssue = (validationKey: MessageKey) => ({
  params: { validationKey },
});
