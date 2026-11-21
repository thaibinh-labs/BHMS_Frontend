import * as React from 'react';

import { useTranslate } from '@/lib/i18n/instance';
import { formatValidationIssue } from '@/lib/i18n/validation';

import {
  isEmptySearch,
  tenantSearchSchema,
  type TenantSearch,
} from '../api/tenant-contracts';
import type { TenantSearchKey } from '../api/tenant-keys';

export type TenantSearchDraft = {
  fullName: string;
  phone: string;
  documentNumber: string;
};

const searchDebounceMs = 350;
export const blankDraft: TenantSearchDraft = {
  fullName: '',
  phone: '',
  documentNumber: '',
};
const noCriteria = tenantSearchSchema.parse({});

const digits = (value: string) => value.replace(/\D/g, '').length;
const longEnough = (value: string, min: number) =>
  value.trim() === '' || value.trim().length >= min;

/** A partial value would only search for noise, so typing waits until each filled field can match. */
const worthSearching = (draft: TenantSearchDraft, document: boolean) =>
  longEnough(draft.fullName, 2) &&
  (draft.phone.trim() === '' || digits(draft.phone) >= 3) &&
  (!document || longEnough(draft.documentNumber, 5));

// Opaque id per submitted search: the query key must not carry the criteria themselves.
let submissions = 0;

/**
 * Criteria for a Tenant search, kept in memory only: never in the URL, the query string or the
 * query key. Typing searches by itself after a pause; submit and clear search at once.
 */
export const useTenantSearch = (canSearchDocument: boolean) => {
  const t = useTranslate();
  const [draft, setDraft] = React.useState(blankDraft);
  const [phoneError, setPhoneError] = React.useState<string>();
  const [applied, setApplied] = React.useState<{
    id: TenantSearchKey['criteria'];
    criteria: TenantSearch;
  }>({ id: 'none', criteria: noCriteria });
  const [page, setPage] = React.useState(1);
  const composing = React.useRef(false);
  const lastSearched = React.useRef('');

  const searchKey = (input: TenantSearchDraft) =>
    JSON.stringify([
      input.fullName.trim(),
      input.phone.trim(),
      canSearchDocument ? input.documentNumber.trim() : '',
    ]);

  const apply = (input: TenantSearchDraft) => {
    lastSearched.current = searchKey(input);
    const result = tenantSearchSchema.safeParse({
      ...input,
      documentNumber: canSearchDocument ? input.documentNumber : '',
    });
    setPhoneError(
      result.success
        ? undefined
        : formatValidationIssue(result.error.issues[0], t),
    );
    if (!result.success) return;
    setApplied({
      id: isEmptySearch(result.data) ? 'none' : (submissions += 1),
      criteria: result.data,
    });
    setPage(1);
  };

  const applyRef = React.useRef(apply);
  applyRef.current = apply;
  React.useEffect(() => {
    const timer = setTimeout(() => {
      if (composing.current || !worthSearching(draft, canSearchDocument))
        return;
      if (searchKey(draft) !== lastSearched.current) applyRef.current(draft);
    }, searchDebounceMs);

    return () => clearTimeout(timer);
    // searchKey only reads canSearchDocument, which is part of the dependencies.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft, canSearchDocument]);

  return {
    draft,
    phoneError,
    applied,
    page,
    setPage,
    filtered: applied.id !== 'none',
    setField: (name: keyof TenantSearchDraft, value: string) =>
      setDraft((current) => ({ ...current, [name]: value })),
    submit: () => apply(draft),
    clear: () => {
      setDraft(blankDraft);
      apply(blankDraft);
    },
    composition: {
      onCompositionStart: () => {
        composing.current = true;
      },
      onCompositionEnd: () => {
        composing.current = false;
        // Wake the pause timer: the composed text is the last change.
        setDraft((current) => ({ ...current }));
      },
    },
  };
};

export type TenantSearchState = ReturnType<typeof useTenantSearch>;
