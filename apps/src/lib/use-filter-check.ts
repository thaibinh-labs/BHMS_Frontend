import * as React from 'react';
import type { z } from 'zod';

import { useTranslate } from '@/lib/i18n/instance';
import { formatValidationIssue } from '@/lib/i18n/validation';

/**
 * The message of a list's filter form when its values do not pass the search schema. `check`
 * takes a `safeParse` result, shows or clears the message and says whether to go on.
 */
export const useFilterCheck = () => {
  const t = useTranslate();
  const [error, setError] = React.useState<string>();

  return {
    error,
    check: (result: z.ZodSafeParseResult<unknown>) => {
      setError(
        result.success
          ? undefined
          : formatValidationIssue(result.error.issues[0], t),
      );

      return result.success;
    },
  };
};
