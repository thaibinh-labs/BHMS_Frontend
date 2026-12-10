import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, RefreshCw } from 'lucide-react';
import * as React from 'react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/form/field-error';
import { InputField } from '@/components/ui/form/input-field';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { auditKeys } from '@/features/audit/api/audit-keys';
import { uuidSchema } from '@/lib/api-contracts';
import type { ApiError } from '@/lib/api-error';
import {
  auditActorFiltersSchema,
  auditFieldErrors,
  type AuditActorFilters,
} from '@/lib/audit-search';
import { useTranslate } from '@/lib/i18n/instance';
import { useSession } from '@/lib/session/session-provider';

import { auditApi } from '../api/audit';
import type { AuditActor } from '../api/audit-contracts';
import {
  auditAuthorityError,
  auditReadPolicy,
} from '../hooks/use-audit-history';

const ActorSearch = ({
  propertyId,
  dates,
  selected,
  choose,
  deny,
}: {
  propertyId: string | null;
  dates: Pick<AuditActorFilters, 'fromUtc' | 'toUtc'>;
  selected: string;
  choose: (actor: AuditActor) => void;
  deny: (error: ApiError) => void;
}) => {
  const t = useTranslate();
  const { actor } = useSession();

  const client = useQueryClient();

  const [text, setText] = React.useState('');
  const [debounced, setDebounced] = React.useState('');
  const [epoch, setEpoch] = React.useState(0);
  const id = React.useId();

  React.useEffect(() => {
    const timer = setTimeout(() => setDebounced(text), 300);

    return () => clearTimeout(timer);
  }, [text]);

  const parsed = auditActorFiltersSchema.safeParse({
    propertyId: propertyId ?? undefined,
    ...dates,
    search: debounced,
    limit: 20,
  });
  const filters = parsed.success ? parsed.data : {};
  const filterIdentity = JSON.stringify(filters);

  const queryKey = React.useMemo(
    () =>
      auditKeys.actors(
        actor,
        propertyId,
        JSON.parse(filterIdentity) as AuditActorFilters,
        `${id}:${epoch}`,
      ),
    [actor, propertyId, filterIdentity, id, epoch],
  );

  const query = useInfiniteQuery({
    ...auditReadPolicy,
    queryKey,
    enabled: parsed.success && text === debounced,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) =>
      auditApi.actors(pageParam ? { cursor: pageParam } : filters, {
        signal,
        propertyId,
      }),
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });

  React.useEffect(() => {
    if (text !== debounced)
      void client.cancelQueries({ queryKey, exact: true });
  }, [text, debounced, client, queryKey]);

  React.useEffect(() => {
    if (auditAuthorityError(query.error)) deny(query.error as ApiError);
  }, [query.error, deny]);

  const cursorFailed =
    (query.error as ApiError | null)?.status === 400 &&
    Boolean(auditFieldErrors(query.error as ApiError).cursor);
  const records =
    text === debounced && !auditAuthorityError(query.error)
      ? query.data?.pages.flatMap((page) => page.items) ?? []
      : [];
  const items = [...new Map(records.map((item) => [item.id, item])).values()];

  return (
    <div className="space-y-3">
      <InputField
        label={t('audit:findActorByName')}
        name="actorSearch"
        type="search"
        maxLength={100}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <p className="text-sm text-muted-foreground">
        {t('audit:currentNameIncludesInactiveAccounts')}{' '}
        {!dates.fromUtc && t('audit:suggestionsCoverTheLast7DaysUseAnExactID')}
      </p>
      {!parsed.success ? (
        <FieldError
          message={t(
            'audit:selectBothValidTimeBoundariesBeforeSearchingForActors',
          )}
        />
      ) : (
        query.isFetching && <p role="status">{t('audit:searchingActors')}</p>
      )}
      {Boolean(query.error) && !auditAuthorityError(query.error) && (
        <Alert variant="destructive" size="compact" className="space-y-2">
          <p>{t('audit:couldNotLoadActorSuggestions')}</p>
          <Button
            type="button"
            variant="secondary"
            icon={<RefreshCw aria-hidden="true" className="size-4" />}
            className="min-h-11"
            onClick={() => {
              if (cursorFailed) setEpoch((value) => value + 1);
              else void query.refetch();
            }}
          >
            {cursorFailed ? t('audit:restartSearch') : t('audit:retrySearch')}
          </Button>
        </Alert>
      )}
      {!query.isFetching &&
        text === debounced &&
        parsed.success &&
        !query.error &&
        !items.length && <p>{t('audit:noMatchingActorsInThisTimeRange')}</p>}
      <ul
        aria-label={t('audit:actorResults')}
        className="max-h-64 space-y-1 overflow-y-auto"
      >
        {items.map((item) => (
          <li key={item.id}>
            <Button
              type="button"
              variant={selected === item.id ? 'secondary' : 'tertiary'}
              aria-pressed={selected === item.id}
              className="h-auto min-h-11 w-full justify-start whitespace-normal text-left"
              onClick={() => choose(item)}
            >
              <span className="min-w-0 break-words">
                {item.displayName &&
                !uuidSchema.safeParse(item.displayName).success
                  ? item.displayName
                  : t('audit:unnamedActor')}
                {!item.isActive && t('audit:inactive')}
              </span>
            </Button>
          </li>
        ))}
      </ul>
      {query.hasNextPage && (
        <Button
          type="button"
          variant="secondary"
          disabled={
            query.isFetching || Boolean(query.error) || text !== debounced
          }
          onClick={() => void query.fetchNextPage()}
        >
          {t('audit:addActor')}
        </Button>
      )}
    </div>
  );
};

export const AuditActorPicker = ({
  propertyId,
  dates,
  selected,
  name,
  choose,
  deny,
  disabled,
}: {
  propertyId: string | null;
  dates: Pick<AuditActorFilters, 'fromUtc' | 'toUtc'>;
  selected: string;
  name?: string;
  choose: (actor: AuditActor) => void;
  deny: (error: ApiError) => void;
  disabled: boolean;
}) => {
  const t = useTranslate();

  const [open, setOpen] = React.useState(false);

  return (
    <div className="grid min-w-0 gap-2">
      <span id="audit-actor-label" className="text-sm font-medium">
        {t('audit:actor')}
      </span>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="secondary"
            id="audit-actor"
            disabled={disabled}
            aria-labelledby="audit-actor-label audit-actor-value"
            className="min-h-11 w-full min-w-0 overflow-hidden [&>span]:w-full [&>span]:justify-between"
          >
            <span id="audit-actor-value" className="truncate">
              {selected
                ? name && !uuidSchema.safeParse(name).success
                  ? name
                  : t('audit:selectedActor')
                : t('audit:selectActor')}
            </span>
            <ChevronDown aria-hidden="true" className="size-4 shrink-0" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          role="dialog"
          aria-label={t('audit:searchAuditActors')}
          align="start"
          className="max-h-[var(--radix-popover-content-available-height)] w-96 max-w-[calc(100vw-2rem)] overflow-y-auto overscroll-contain"
        >
          {open && (
            <ActorSearch
              propertyId={propertyId}
              dates={dates}
              selected={selected}
              choose={(actor) => {
                choose(actor);
                setOpen(false);
              }}
              deny={deny}
            />
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
};
