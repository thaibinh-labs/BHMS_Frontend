import { useRef, useState } from 'react';

import { useControlledErrors } from '@/lib/i18n/controlled-errors';

import {
  accountErrors,
  reasonErrors,
  type AccountDraft,
  type DraftAssignment,
  type FormErrors,
} from '../lib/user-create-model';

const emptyAccount: AccountDraft = {
  login: '',
  name: '',
  password: '',
  confirmation: '',
};

const fieldNames: Record<keyof AccountDraft, string> = {
  login: 'profile.loginIdentifier',
  name: 'profile.displayName',
  password: 'credentials.initialPassword',
  confirmation: 'confirmation',
};

export const useUserCreateDraft = () => {
  const [account, setAccount] = useState(emptyAccount);
  const [owner, setOwner] = useState(false);
  const [assignments, setAssignments] = useState<DraftAssignment[]>([]);
  const [reason, setReason] = useState('');
  const [step, setStep] = useState(0);
  const [visited, setVisited] = useState(0);
  const [returnToReview, setReturnToReview] = useState(false);

  const { errors, setErrors } = useControlledErrors(false);

  const validated = useRef(new Set<string>());
  const [focus, setFocus] = useState<{
    field?: string;
    sequence: number;
  }>({
    sequence: 0,
  });

  const requestFocus = (field?: string) =>
    setFocus((old) => ({ field, sequence: old.sequence + 1 }));

  const showErrors = (next: FormErrors) => {
    Object.keys(next).forEach((field) => validated.current.add(field));
    setErrors(next);
    requestFocus(Object.keys(next)[0]);
  };

  const go = (next: number) => {
    setStep(next);
    setVisited((old) => Math.max(old, next));
    requestFocus();
  };

  const edit = (next: number) => {
    setReturnToReview(true);
    go(next);
  };

  const updateAccount = (key: keyof AccountDraft, value: string) => {
    const next = { ...account, [key]: value };
    setAccount(next);
    const invalid = accountErrors(next);
    setErrors((old) => {
      const updated = { ...old };
      const fields = [
        fieldNames[key],
        ...(key === 'password' ? ['confirmation'] : []),
      ];

      for (const field of fields)
        if (validated.current.has(field) || old[field]) {
          if (invalid[field]) updated[field] = invalid[field];
          else delete updated[field];
        }

      return updated;
    });
  };

  const validateAccount = () => {
    Object.values(fieldNames).forEach((field) => validated.current.add(field));

    return accountErrors(account);
  };

  const updateReason = (value: string) => {
    setReason(value);
    if (validated.current.has('reason') || errors.reason)
      setErrors((old) => {
        const next = { ...old };
        const message = reasonErrors(value).reason;
        if (message) next.reason = message;
        else delete next.reason;

        return next;
      });
  };

  const validateReason = () => {
    validated.current.add('reason');

    return reasonErrors(reason);
  };

  const updateAssignment = (row: DraftAssignment) => {
    setAssignments((old) =>
      old.map((item) => (item.draftId === row.draftId ? row : item)),
    );
    setErrors((old) =>
      Object.fromEntries(
        Object.entries(old).filter(
          ([key]) =>
            !key.startsWith(`assignments.${row.draftId}.`) &&
            key !== 'access.assignments',
        ),
      ),
    );
  };

  const clearSecrets = () => {
    setAccount((old) => ({ ...old, password: '', confirmation: '' }));
    validated.current.delete('credentials.initialPassword');
    validated.current.delete('confirmation');
  };

  return {
    account,
    updateAccount,
    validateAccount,
    clearSecrets,
    owner,
    setOwner,
    assignments,
    setAssignments,
    updateAssignment,
    reason,
    updateReason,
    validateReason,
    step,
    visited,
    returnToReview,
    setReturnToReview,
    go,
    edit,
    errors,
    setErrors,
    showErrors,
    focus,
    dirty: Boolean(
      account.login ||
        account.name ||
        account.password ||
        account.confirmation ||
        owner ||
        assignments.length ||
        reason,
    ),
  };
};
