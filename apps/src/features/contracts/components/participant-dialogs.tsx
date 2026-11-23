import { UserPlus, X } from 'lucide-react';
import * as React from 'react';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { DatePicker } from '@/components/ui/date-time-picker';
import {
  FormDialog,
  FormDialogBody,
  FormDialogFooter,
} from '@/components/ui/dialog/form-dialog';
import { Input } from '@/components/ui/input';
import {
  searchTenants,
  tenantCreateHref,
  type TenantSummary,
} from '@/features/tenants/tenant-reads';
import { isApiError } from '@/lib/api-error';
import { useTranslate } from '@/lib/i18n/instance';

import type { Contract } from '../api/contract-contracts';
import { useContractWriteCommand } from '../hooks/use-contract-command';
import {
  addPeople,
  changePerson,
  listPeople,
  participantsInput,
  planOf,
  removePerson,
  roleOf,
  tenantCriteria,
  type People,
  type Person,
  type Role,
} from '../lib/contract-people';

type Common = {
  propertyId: string;
  contract: Contract;
  people: People;
  close: () => void;
  reload: () => void;
};

/** One modal is one save: the whole list is replaced from the server's copy with its version. */
const useSave = ({
  propertyId,
  contract,
  close,
}: Pick<Common, 'propertyId' | 'contract' | 'close'>) => {
  const command = useContractWriteCommand(propertyId, contract.id);

  const save = async (next: People) => {
    const outcome = await command.run({
      kind: 'participants',
      input: participantsInput(next, contract.version),
    });
    if (outcome?.updated) close();
  };

  return { command, save };
};

/** A failed save is explained inside the modal that tried it. */
const SaveProblem = ({
  command,
  reload,
}: {
  command: ReturnType<typeof useContractWriteCommand>;
  reload: () => void;
}) => {
  const t = useTranslate();
  const error = command.error;
  if (!error) return null;

  if (error.kind === 'concurrency-conflict')
    return (
      <Alert variant="warning">
        <AlertTitle>{t('contracts:participantsChangedTitle')}</AlertTitle>
        <AlertDescription>
          <p>{t('contracts:participantsChangedReload')}</p>
          <Button
            type="button"
            className="mt-2"
            variant="outline"
            onClick={reload}
          >
            {t('contracts:reload')}
          </Button>
        </AlertDescription>
      </Alert>
    );

  const locked = Boolean(error.fieldErrors.Participants);
  const eligibility =
    (error.fieldErrors.PrimaryContractHolderTenantId?.length ?? 0) +
      (error.fieldErrors.CoTenantIds?.length ?? 0) >
    0;
  if (
    !locked &&
    !eligibility &&
    error.kind !== 'lifecycle-conflict' &&
    error.kind !== 'validation'
  )
    return null;

  return (
    <Alert variant={locked ? 'warning' : 'destructive'}>
      <AlertTitle>{t('contracts:participantsNotSaved')}</AlertTitle>
      <AlertDescription>
        <p>
          {locked
            ? t('contracts:participantsLockedByDeposit')
            : eligibility
              ? t('contracts:everyParticipantMustBeAnActiveLinkedTenant')
              : error.fieldErrors.Occupants?.[0] ?? error.detail ?? error.title}
        </p>
      </AlertDescription>
    </Alert>
  );
};

const pageSize = 20;
const debounceMs = 300;

/** Picks one or many Tenants of the Property to add. They live in the Room and do not sign until edited. */
export const AddPeopleDialog = ({
  propertyId,
  contract,
  people,
  close,
  reload,
  canCreate,
}: Common & { canCreate: boolean }) => {
  const t = useTranslate();
  const { command, save } = useSave({ propertyId, contract, close });
  const [search, setSearch] = React.useState('');
  const [page, setPage] = React.useState(1);
  const [items, setItems] = React.useState<readonly TenantSummary[]>([]);
  const [total, setTotal] = React.useState(0);
  const [state, setState] = React.useState<'loading' | 'ready' | 'error'>(
    'loading',
  );
  const [attempt, setAttempt] = React.useState(0);
  const [selected, setSelected] = React.useState<
    ReadonlyMap<string, TenantSummary>
  >(new Map());

  const known = new Set(listPeople(people).map((person) => person.tenantId));
  const count = people.occupants.length + selected.size;
  const over = count > contract.roomCapacity;

  React.useEffect(() => {
    const controller = new AbortController();
    setState('loading');
    const timer = window.setTimeout(
      () =>
        void searchTenants(
          propertyId,
          { ...tenantCriteria(search), page, pageSize },
          controller.signal,
        )
          .then((result) => {
            setItems((current) =>
              page === 1 ? result.items : [...current, ...result.items],
            );
            setTotal(result.totalCount);
            setState('ready');
          })
          .catch((cause: unknown) => {
            // An aborted request is a newer search, not a failure.
            if (controller.signal.aborted) return;
            if (!isApiError(cause)) throw cause;
            setState('error');
          }),
      search ? debounceMs : 0,
    );

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [propertyId, search, page, attempt]);

  const toggle = (tenant: TenantSummary, on: boolean) =>
    setSelected((current) => {
      const next = new Map(current);
      if (on) next.set(tenant.id, tenant);
      else next.delete(tenant.id);

      return next;
    });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!selected.size || over) return;
    void save(
      addPeople(
        people,
        [...selected.values()].map((tenant) => ({
          tenantId: tenant.id,
          fullName: tenant.fullName,
          phone: tenant.phone,
        })),
        contract.startDate,
      ),
    );
  };

  return (
    <FormDialog
      title={t('contracts:addPeopleTitle')}
      description={t('contracts:addPeopleHelp')}
      busy={command.busy}
      close={close}
    >
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={submit}
      >
        <FormDialogBody>
          <Input
            type="search"
            autoComplete="off"
            aria-label={t('contracts:searchForATenant')}
            placeholder={t('contracts:searchForATenant')}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.preventDefault();
            }}
          />
          {selected.size > 0 && (
            <ul
              aria-label={t('contracts:selectedPeople')}
              className="flex flex-wrap gap-2"
            >
              {[...selected.values()].map((tenant) => (
                <li key={tenant.id}>
                  <button
                    type="button"
                    aria-label={t('contracts:unselectValue', {
                      v0: tenant.fullName,
                    })}
                    className="inline-flex min-h-8 items-center gap-1 rounded-full border bg-muted px-3 text-metadata"
                    onClick={() => toggle(tenant, false)}
                  >
                    {tenant.fullName}
                    <X aria-hidden="true" className="size-3" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {state === 'error' ? (
            <Alert variant="destructive">
              <AlertDescription>
                <p>{t('contracts:tenantsCouldNotBeLoaded')}</p>
                <Button
                  type="button"
                  className="mt-2"
                  variant="outline"
                  onClick={() => setAttempt((current) => current + 1)}
                >
                  {t('common:tryAgain')}
                </Button>
              </AlertDescription>
            </Alert>
          ) : items.length === 0 && state === 'ready' ? (
            <p className="text-body text-muted-foreground">
              {t('contracts:noMatchingTenants')}
            </p>
          ) : (
            <ul className="divide-y rounded-md border">
              {items.map((tenant) => {
                const joined = known.has(tenant.id);
                const inactive = tenant.status !== 'active';
                const note = joined
                  ? t('contracts:alreadyInContract')
                  : inactive
                    ? t('contracts:tenantInactive')
                    : null;

                return (
                  <li key={tenant.id}>
                    {/* eslint-disable-next-line jsx-a11y/label-has-associated-control -- the Checkbox is a nested button control */}
                    <label
                      className={`flex min-h-touch items-center gap-3 px-3 py-2 text-body ${joined || inactive ? 'opacity-60' : 'cursor-pointer'}`}
                    >
                      <Checkbox
                        checked={joined || selected.has(tenant.id)}
                        disabled={joined || inactive}
                        onCheckedChange={(on) => toggle(tenant, on === true)}
                      />
                      <span className="min-w-0">
                        <span className="block break-words font-medium">
                          {tenant.fullName}
                        </span>
                        <span className="block text-metadata text-muted-foreground">
                          {[tenant.phone, note].filter(Boolean).join(' · ')}
                        </span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
          {state === 'loading' && (
            <p role="status" className="text-metadata text-muted-foreground">
              {t('common:loadingData')}
            </p>
          )}
          {state === 'ready' && items.length < total && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setPage((current) => current + 1)}
            >
              {t('common:loadMore')}
            </Button>
          )}
          <div className="space-y-1 text-metadata text-muted-foreground">
            {canCreate && (
              <Button
                type="button"
                variant="ghost"
                onClick={() =>
                  window.open(
                    tenantCreateHref(propertyId),
                    '_blank',
                    'noopener,noreferrer',
                  )
                }
              >
                <UserPlus aria-hidden="true" className="size-4" />
                {t('contracts:createANewTenant')}
              </Button>
            )}
            <p>{t('contracts:tenantOfAnotherPropertyHint')}</p>
          </div>
          {over && (
            <p role="alert" className="text-body text-destructive">
              {t('contracts:exceedsCapacityValueOfValue', {
                v0: count,
                v1: contract.roomCapacity,
              })}
            </p>
          )}
          <SaveProblem
            command={command}
            reload={() => {
              close();
              reload();
            }}
          />
        </FormDialogBody>
        <FormDialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={command.busy}
            onClick={close}
          >
            {t('common:cancel')}
          </Button>
          <Button
            type="submit"
            isLoading={command.busy}
            disabled={
              command.busy || command.forbidden || !selected.size || over
            }
          >
            {selected.size
              ? t('contracts:addPeopleValue', { v0: selected.size })
              : t('contracts:addPerson')}
          </Button>
        </FormDialogFooter>
      </form>
    </FormDialog>
  );
};

/** Edits one person: the role in the Contract, whether they live in the Room, and from when. */
export const EditPersonDialog = ({
  propertyId,
  contract,
  people,
  person,
  close,
  reload,
}: Common & { person: Person }) => {
  const t = useTranslate();
  const { command, save } = useSave({ propertyId, contract, close });
  const role = roleOf(people, person.tenantId);
  const plan = planOf(people, person.tenantId);
  const [nextRole, setNextRole] = React.useState<Role>(role);
  const [lives, setLives] = React.useState(Boolean(plan));
  const [start, setStart] = React.useState(
    plan?.plannedStartDate ?? contract.startDate,
  );

  const early = lives && start < contract.startDate;
  const count =
    people.occupants.filter(
      (entry) => entry.person.tenantId !== person.tenantId,
    ).length + (lives ? 1 : 0);
  const over = count > contract.roomCapacity;

  const roles: { value: Role; label: string }[] = [
    { value: 'primary', label: t('contracts:primaryHolderMark') },
    { value: 'co', label: t('contracts:coTenantRole') },
    { value: 'none', label: t('contracts:occupantOnly') },
  ];

  return (
    <FormDialog
      title={person.fullName}
      description={person.phone ?? undefined}
      busy={command.busy}
      close={close}
    >
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => {
          event.preventDefault();
          if (early || over) return;
          void save(
            changePerson(
              people,
              person,
              nextRole,
              lives ? { person, plannedStartDate: start } : undefined,
            ),
          );
        }}
      >
        <FormDialogBody>
          {role === 'primary' ? (
            <div className="space-y-1">
              <p className="text-body font-medium">
                {t('contracts:roleColumn')}
              </p>
              <p className="text-body">{t('contracts:primaryHolderMark')}</p>
              <p className="text-metadata text-muted-foreground">
                {t('contracts:primaryHolderChangeHelp')}
              </p>
            </div>
          ) : (
            <fieldset className="space-y-2">
              <legend className="text-body font-medium">
                {t('contracts:roleColumn')}
              </legend>
              {roles.map((item) => (
                <label
                  key={item.value}
                  className="flex min-h-touch items-center gap-2 text-body"
                >
                  <input
                    type="radio"
                    name="person-role"
                    className="size-4 accent-primary"
                    checked={nextRole === item.value}
                    onChange={() => setNextRole(item.value)}
                  />
                  {item.label}
                </label>
              ))}
              {nextRole === 'primary' && (
                <p className="text-metadata text-muted-foreground">
                  {t('contracts:oldPrimaryBecomesCoTenant')}
                </p>
              )}
            </fieldset>
          )}
          <div className="space-y-2">
            <label className="flex min-h-touch items-center gap-2 text-body">
              <Checkbox
                checked={lives}
                onCheckedChange={(on) => setLives(on === true)}
              />
              {t('contracts:livesInTheRoom')}
            </label>
            {over && (
              <p role="alert" className="text-body text-destructive">
                {t('contracts:exceedsCapacityValueOfValue', {
                  v0: count,
                  v1: contract.roomCapacity,
                })}
              </p>
            )}
            {lives && (
              <DatePicker
                label={t('contracts:plannedStartOfValue', {
                  v0: person.fullName,
                })}
                name="person-start"
                value={start}
                timeZone="Asia/Ho_Chi_Minh"
                error={
                  early
                    ? t('contracts:plannedStartBeforeContractStart')
                    : undefined
                }
                onValueChange={setStart}
              />
            )}
          </div>
          <SaveProblem
            command={command}
            reload={() => {
              close();
              reload();
            }}
          />
        </FormDialogBody>
        <FormDialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={command.busy}
            onClick={close}
          >
            {t('common:cancel')}
          </Button>
          <Button
            type="submit"
            isLoading={command.busy}
            disabled={command.busy || command.forbidden || early || over}
          >
            {t('common:save')}
          </Button>
        </FormDialogFooter>
      </form>
    </FormDialog>
  );
};

/** Removing saves at once, so it asks first. */
export const RemovePersonDialog = ({
  propertyId,
  contract,
  people,
  person,
  close,
  reload,
}: Common & { person: Person }) => {
  const t = useTranslate();
  const { command, save } = useSave({ propertyId, contract, close });

  return (
    <FormDialog
      title={t('contracts:removePersonTitleValue', { v0: person.fullName })}
      description={t('contracts:removePersonHelp')}
      busy={command.busy}
      close={close}
    >
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => {
          event.preventDefault();
          void save(removePerson(people, person.tenantId));
        }}
      >
        <FormDialogBody>
          <SaveProblem
            command={command}
            reload={() => {
              close();
              reload();
            }}
          />
        </FormDialogBody>
        <FormDialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={command.busy}
            onClick={close}
          >
            {t('common:cancel')}
          </Button>
          <Button
            type="submit"
            variant="destructive"
            isLoading={command.busy}
            disabled={command.busy || command.forbidden}
          >
            {t('contracts:removePerson')}
          </Button>
        </FormDialogFooter>
      </form>
    </FormDialog>
  );
};
