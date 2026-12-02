import * as React from 'react';

import { DataTable, type DataTableColumn } from '@/components/data-display';
import { ImpactNote } from '@/components/data-display';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { buttonIcons } from '@/components/ui/button/button-icons';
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
  type TenantSummary,
} from '@/features/tenants/tenant-reads';
import { isApiError } from '@/lib/api-error';
import { useTranslate } from '@/lib/i18n/instance';
import { cn } from '@/utils/cn';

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

const pageSize = 10;
const debounceMs = 300;

/** Picks one or many Tenants of the Property: 10 at a time, more on request, or found by search. */
export const AddPeopleDialog = ({
  propertyId,
  contract,
  people,
  close,
  reload,
}: Common) => {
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
  const free = contract.roomCapacity - people.occupants.length - selected.size;
  const over = free < 0;
  const pickable = (tenant: TenantSummary) =>
    tenant.status === 'active' && !known.has(tenant.id);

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

  const columns: DataTableColumn<TenantSummary>[] = [
    {
      id: 'pick',
      header: <span className="sr-only">{t('contracts:selectColumn')}</span>,
      className: 'w-12',
      cell: (tenant) => (
        <Checkbox
          aria-label={tenant.fullName}
          checked={known.has(tenant.id) || selected.has(tenant.id)}
          disabled={!pickable(tenant)}
          onCheckedChange={(on) => toggle(tenant, on === true)}
        />
      ),
    },
    {
      id: 'person',
      header: t('contracts:personColumn'),
      cell: (tenant) => (
        <span className="break-words font-medium">{tenant.fullName}</span>
      ),
    },
    {
      id: 'phone',
      header: t('contracts:phoneColumn'),
      cell: (tenant) => tenant.phone ?? '',
    },
    {
      id: 'status',
      header: t('contracts:statusColumn'),
      cell: (tenant) =>
        known.has(tenant.id) ? (
          <span className="text-muted-foreground">
            {t('contracts:alreadyInContract')}
          </span>
        ) : tenant.status !== 'active' ? (
          <span className="text-muted-foreground">
            {t('contracts:tenantInactive')}
          </span>
        ) : null,
    },
  ];

  return (
    <FormDialog
      title={t('contracts:addPerson')}
      busy={command.busy}
      close={close}
      size="xl"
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
            aria-label={t('contracts:searchByNameOrPhone')}
            placeholder={t('contracts:searchByNameOrPhone')}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.preventDefault();
            }}
          />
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
          ) : items.length === 0 ? (
            <p role="status" className="text-body text-muted-foreground">
              {state === 'loading'
                ? t('common:loadingData')
                : t('contracts:noMatchingTenants')}
            </p>
          ) : (
            <>
              <DataTable
                label={t('contracts:tenants')}
                data={items}
                columns={columns}
                getRowId={(tenant) => tenant.id}
                onRowClick={(tenant) => {
                  if (pickable(tenant))
                    toggle(tenant, !selected.has(tenant.id));
                }}
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-metadata text-muted-foreground">
                  {t('contracts:shownOfTotalValue', {
                    v0: items.length,
                    v1: total,
                  })}
                </p>
                {items.length < total && (
                  <Button
                    type="button"
                    variant="outline"
                    isLoading={state === 'loading'}
                    onClick={() => setPage((current) => current + 1)}
                  >
                    {t('contracts:showMore')}
                  </Button>
                )}
              </div>
            </>
          )}
          <SaveProblem
            command={command}
            reload={() => {
              close();
              reload();
            }}
          />
        </FormDialogBody>
        <FormDialogFooter className="sm:justify-between">
          <p
            role="status"
            className={cn(
              'text-body',
              over ? 'text-destructive' : 'text-muted-foreground',
            )}
          >
            {over
              ? t('contracts:exceedsCapacityValueOfValue', {
                  v0: contract.roomCapacity - free,
                  v1: contract.roomCapacity,
                })
              : t('contracts:selectedFreeValue', {
                  v0: selected.size,
                  v1: free,
                })}
          </p>
          <div className="flex gap-2">
            <Button
              icon={buttonIcons.cancel}
              type="button"
              variant="outline"
              disabled={command.busy}
              onClick={close}
            >
              {t('common:cancel')}
            </Button>
            <Button
              icon={buttonIcons.confirm}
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
          </div>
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
  const unchanged =
    nextRole === role &&
    lives === Boolean(plan) &&
    (!lives || start === (plan?.plannedStartDate ?? contract.startDate));
  const count =
    people.occupants.filter(
      (entry) => entry.person.tenantId !== person.tenantId,
    ).length + (lives ? 1 : 0);
  const over = count > contract.roomCapacity;

  const roles: { value: Role; label: string; help: string }[] = [
    {
      value: 'primary',
      label: t('contracts:primaryHolderMark'),
      help: t('contracts:roleHelpPrimary'),
    },
    {
      value: 'co',
      label: t('contracts:coTenantRole'),
      help: t('contracts:roleHelpCo'),
    },
    {
      value: 'none',
      label: t('contracts:occupantOnly'),
      help: t('contracts:roleHelpOccupant'),
    },
  ];
  const prefix = React.useId();
  const occupantOnly = nextRole === 'none';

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
          if (early || over || unchanged) return;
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
                {t('contracts:standingTitle')}
              </p>
              <p className="text-body">{t('contracts:primaryHolderMark')}</p>
              <p className="text-metadata text-muted-foreground">
                {t('contracts:primaryHolderChangeHelp')}
              </p>
            </div>
          ) : (
            <fieldset className="space-y-2">
              <legend className="text-body font-medium">
                {t('contracts:standingTitle')}
              </legend>
              {roles.map((item) => (
                // The input is named by the title only; the help is its description.

                <label
                  key={item.value}
                  className={cn(
                    'flex cursor-pointer items-start gap-3 rounded-md border p-3',
                    nextRole === item.value && 'border-primary bg-muted',
                  )}
                >
                  <input
                    type="radio"
                    name="person-role"
                    className="mt-1 size-4 accent-primary"
                    aria-labelledby={`${prefix}-${item.value}`}
                    aria-describedby={`${prefix}-${item.value}-help`}
                    checked={nextRole === item.value}
                    onChange={() => {
                      setNextRole(item.value);
                      // Someone who only lives there has no other reason to be listed.
                      if (item.value === 'none') setLives(true);
                    }}
                  />
                  <span className="min-w-0">
                    <span
                      id={`${prefix}-${item.value}`}
                      className="block text-body font-medium"
                    >
                      {item.label}
                    </span>
                    <span
                      id={`${prefix}-${item.value}-help`}
                      className="block text-metadata text-muted-foreground"
                    >
                      {item.help}
                    </span>
                  </span>
                </label>
              ))}
              {nextRole === 'primary' && (
                <p className="text-metadata text-muted-foreground">
                  {t('contracts:oldPrimaryBecomesCoTenant')}
                </p>
              )}
            </fieldset>
          )}
          <fieldset className="space-y-2">
            <legend className="text-body font-medium">
              {t('contracts:livesColumn')}
            </legend>
            <label className="flex min-h-touch items-center gap-2 text-body">
              <Checkbox
                checked={lives}
                disabled={occupantOnly}
                onCheckedChange={(on) => setLives(on === true)}
              />
              {t('contracts:livesInTheRoom')}
            </label>
            {occupantOnly && (
              <p className="text-metadata text-muted-foreground">
                {t('contracts:occupantAlwaysLives')}
              </p>
            )}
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
          </fieldset>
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
            icon={buttonIcons.cancel}
            type="button"
            variant="outline"
            disabled={command.busy}
            onClick={close}
          >
            {t('common:cancel')}
          </Button>
          <Button
            icon={buttonIcons.save}
            type="submit"
            isLoading={command.busy}
            disabled={
              command.busy || command.forbidden || early || over || unchanged
            }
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
          <ImpactNote notices={[t('contracts:removePersonHelp')]} />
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
            icon={buttonIcons.cancel}
            type="button"
            variant="outline"
            disabled={command.busy}
            onClick={close}
          >
            {t('common:cancel')}
          </Button>
          <Button
            icon={buttonIcons.remove}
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
