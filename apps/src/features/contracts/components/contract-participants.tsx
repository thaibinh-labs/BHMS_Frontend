import { Pencil, X } from 'lucide-react';
import * as React from 'react';

import {
  DataTable,
  StatusBadge,
  type DataTableColumn,
} from '@/components/data-display';
import { FormActionBar } from '@/components/layouts';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { DatePicker } from '@/components/ui/date-time-picker';
import { DialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { tenantCreateHref } from '@/features/tenants/tenant-reads';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useDirtyForm } from '@/lib/unsaved-changes';
import { cn } from '@/utils/cn';

import type { Contract } from '../api/contract-contracts';
import { useContractWriteCommand } from '../hooks/use-contract-command';
import { occupantStatusLabel } from '../lib/contract-labels';
import { useContractFormat } from '../lib/use-contract-format';

import { TenantPicker } from './tenant-picker';

type Person = { tenantId: string; fullName: string; phone?: string | null };
type Plan = { person: Person; plannedStartDate: string };
type Draft = { primaryId: string; members: Person[]; occupants: Plan[] };

const initialDraft = (contract: Contract): Draft => {
  const members = (contract.members ?? []).map((member) => ({
    tenantId: member.tenantId,
    fullName: member.fullName,
    phone: member.phone,
  }));
  const primary = contract.members?.find((member) => member.isPrimary);

  return {
    primaryId: primary?.tenantId ?? members[0]?.tenantId ?? '',
    members,
    occupants: (contract.occupants ?? [])
      .filter((occupant) => occupant.status !== 'cancelled')
      .map((occupant) => ({
        person: { tenantId: occupant.tenantId, fullName: occupant.fullName },
        plannedStartDate: occupant.startDate,
      })),
  };
};

const sameDraft = (a: Draft, b: Draft) =>
  JSON.stringify(a) === JSON.stringify(b);

/** Each person once: the primary holder first, then the other members, then those who only live there. */
const peopleOf = (draft: Draft): Person[] => {
  const seen = new Map<string, Person>();
  for (const member of draft.members) seen.set(member.tenantId, member);
  for (const plan of draft.occupants)
    if (!seen.has(plan.person.tenantId))
      seen.set(plan.person.tenantId, plan.person);

  return [...seen.values()].sort(
    (a, b) =>
      Number(b.tenantId === draft.primaryId) -
      Number(a.tenantId === draft.primaryId),
  );
};

type Role = 'primary' | 'co' | 'none';

/** Edits one person: the role in the Contract, whether they live in the Room, and from when. */
const PersonDialog = ({
  person,
  role,
  plan,
  contractStart,
  onApply,
  close,
}: {
  person: Person;
  role: Role;
  plan?: Plan;
  contractStart: string;
  onApply: (role: Role, plan: Plan | undefined) => void;
  close: () => void;
}) => {
  const t = useTranslate();
  const [nextRole, setNextRole] = React.useState<Role>(role);
  const [lives, setLives] = React.useState(Boolean(plan));
  const [start, setStart] = React.useState(
    plan?.plannedStartDate ?? contractStart,
  );
  const early = lives && start < contractStart;

  const roles: { value: Role; label: string }[] = [
    { value: 'primary', label: t('contracts:primaryHolderMark') },
    { value: 'co', label: t('contracts:coTenantRole') },
    { value: 'none', label: t('contracts:occupantOnly') },
  ];

  return (
    <FormDialog
      title={person.fullName}
      description={person.phone ?? undefined}
      close={close}
    >
      <form
        noValidate
        className="min-h-0 space-y-form overflow-y-auto px-card pb-card"
        onSubmit={(event) => {
          event.preventDefault();
          if (early) return;
          onApply(
            nextRole,
            lives ? { person, plannedStartDate: start } : undefined,
          );
          close();
        }}
      >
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
        </fieldset>
        <div className="space-y-2">
          <label className="flex min-h-touch items-center gap-2 text-body">
            <Checkbox
              checked={lives}
              onCheckedChange={(on) => setLives(on === true)}
            />
            {t('contracts:livesInTheRoom')}
          </label>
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
        <DialogFooter>
          <Button type="button" variant="outline" onClick={close}>
            {t('common:cancel')}
          </Button>
          <Button type="submit">{t('common:done')}</Button>
        </DialogFooter>
      </form>
    </FormDialog>
  );
};

/**
 * The people of a draft in one table, saved as one full replace. A person has a role in
 * the Contract (primary holder, co-tenant, or neither) and may live in the Room; the
 * two are kept apart as the API does (`members` and `occupants`). A row opens a dialog to
 * edit both. The editor starts from the server's copy and is rebuilt only when the
 * Contract version changes.
 */
export const ContractParticipants = ({
  propertyId,
  contract,
  reload,
}: {
  propertyId: string;
  contract: Contract;
  reload: () => void;
}) => {
  const t = useTranslate();
  const format = useContractFormat();
  const context = usePropertyContext();
  const command = useContractWriteCommand(propertyId, contract.id);

  const original = React.useMemo(() => initialDraft(contract), [contract]);
  const [draft, setDraft] = React.useState(original);
  const [saved, setSaved] = React.useState(false);
  const [editing, setEditing] = React.useState<string>();
  const canManage = context.can('contract.manage');
  // A standing deposit locks the people, so the tab says so instead of failing on save.
  const editable =
    contract.status === 'draft' && canManage && !contract.termsLocked;
  const changed = !sameDraft(draft, original);
  useDirtyForm(editable && changed, command.busy);

  // A new server copy (after a save or a reload) replaces the editor.
  React.useEffect(() => {
    setDraft(original);
  }, [original]);

  const over = draft.occupants.length > contract.roomCapacity;
  const earlyStart = draft.occupants.some(
    (plan) => plan.plannedStartDate < contract.startDate,
  );
  const people = peopleOf(draft);
  const lives = (id: string) =>
    draft.occupants.find((plan) => plan.person.tenantId === id);
  const isMember = (id: string) =>
    draft.members.some((member) => member.tenantId === id);
  const roleOf = (id: string): Role =>
    id === draft.primaryId ? 'primary' : isMember(id) ? 'co' : 'none';

  // A new person lives in the Room and does not sign; the roles are set in the dialog.
  const addPerson = (person: Person) =>
    setDraft((current) =>
      peopleOf(current).some((entry) => entry.tenantId === person.tenantId)
        ? current
        : {
            ...current,
            occupants: [
              ...current.occupants,
              { person, plannedStartDate: contract.startDate },
            ],
          },
    );

  const apply = (person: Person, role: Role, plan: Plan | undefined) =>
    setDraft((current) => {
      const id = person.tenantId;
      const others = current.members.filter((m) => m.tenantId !== id);
      const primaryId = role === 'primary' ? id : current.primaryId;
      const members =
        role === 'none' && id !== primaryId ? others : [...others, person];

      return {
        ...current,
        primaryId,
        members,
        occupants: [
          ...current.occupants.filter((entry) => entry.person.tenantId !== id),
          ...(plan ? [plan] : []),
        ],
      };
    });
  const remove = (person: Person) =>
    setDraft((current) => ({
      ...current,
      members: current.members.filter((m) => m.tenantId !== person.tenantId),
      occupants: current.occupants.filter(
        (plan) => plan.person.tenantId !== person.tenantId,
      ),
    }));

  const save = async () => {
    setSaved(false);
    const outcome = await command.run({
      kind: 'participants',
      input: {
        primaryContractHolderTenantId: draft.primaryId,
        coTenantIds: draft.members
          .filter((member) => member.tenantId !== draft.primaryId)
          .map((member) => member.tenantId),
        occupants: draft.occupants.map((plan) => ({
          tenantId: plan.person.tenantId,
          plannedStartDate: plan.plannedStartDate,
        })),
        version: contract.version,
      },
    });
    if (outcome?.updated) setSaved(true);
  };

  const error = command.error;
  const locked = Boolean(error?.fieldErrors.Participants);
  const eligibility = error
    ? [
        ...(error.fieldErrors.PrimaryContractHolderTenantId ?? []),
        ...(error.fieldErrors.CoTenantIds ?? []),
      ]
    : [];
  const stale = error?.kind === 'concurrency-conflict';
  const signsButDoesNotLive = people.filter(
    (person) => !lives(person.tenantId) && roleOf(person.tenantId) !== 'none',
  );

  const columns: DataTableColumn<Person>[] = [
    {
      id: 'person',
      header: t('contracts:personColumn'),
      cell: (person) => (
        <div className="min-w-0">
          <p className="break-words font-medium">{person.fullName}</p>
          {person.phone && (
            <p className="text-metadata text-muted-foreground">
              {person.phone}
            </p>
          )}
        </div>
      ),
    },
    {
      id: 'role',
      header: t('contracts:roleColumn'),
      cell: (person) => {
        const role = roleOf(person.tenantId);

        return role === 'primary' ? (
          <StatusBadge
            label={t('contracts:primaryHolderMark')}
            tone="information"
          />
        ) : role === 'co' ? (
          <StatusBadge label={t('contracts:coTenantRole')} />
        ) : (
          <span className="text-muted-foreground">
            {t('contracts:occupantOnly')}
          </span>
        );
      },
    },
    {
      id: 'lives',
      header: t('contracts:livesColumn'),
      cell: (person) => {
        const plan = lives(person.tenantId);
        const stored = contract.occupants?.find(
          (occupant) => occupant.tenantId === person.tenantId,
        );
        if (!plan && !stored)
          return (
            <span className="text-muted-foreground">
              {t('contracts:doesNotLive')}
            </span>
          );

        return stored && !editable
          ? `${occupantStatusLabel(stored.status, t)} · ${format.date(stored.startDate)}${stored.endDate ? ` – ${format.date(stored.endDate)}` : ''}`
          : format.date(plan?.plannedStartDate ?? contract.startDate);
      },
    },
  ];
  const editingPerson = people.find((person) => person.tenantId === editing);

  return (
    <div className="space-y-section">
      {editingPerson && (
        <PersonDialog
          person={editingPerson}
          role={roleOf(editingPerson.tenantId)}
          plan={lives(editingPerson.tenantId)}
          contractStart={contract.startDate}
          onApply={(role, plan) => apply(editingPerson, role, plan)}
          close={() => setEditing(undefined)}
        />
      )}
      <div className="grid items-start gap-section xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card className="min-w-0 p-card">
          <DataTable
            label={t('contracts:participants')}
            data={people}
            columns={columns}
            getRowId={(person) => person.tenantId}
            rowActions={
              editable
                ? (person) => (
                    <div className="flex justify-end gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-label={t('contracts:editPersonValue', {
                          v0: person.fullName,
                        })}
                        onClick={() => setEditing(person.tenantId)}
                      >
                        <Pencil aria-hidden="true" className="size-4" />
                      </Button>
                      {person.tenantId !== draft.primaryId && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={t('contracts:removePersonValue', {
                            v0: person.fullName,
                          })}
                          onClick={() => remove(person)}
                        >
                          <X aria-hidden="true" className="size-4" />
                        </Button>
                      )}
                    </div>
                  )
                : undefined
            }
          />
        </Card>

        <Card className="min-w-0 space-y-form p-card">
          <h2 className="text-section-title">{t('contracts:capacityTitle')}</h2>
          <div className="space-y-1">
            <p
              role="status"
              className={cn(
                'tabular-nums',
                over && 'font-medium text-destructive-text',
              )}
            >
              {t('contracts:occupantCountValueOfValue', {
                v0: draft.occupants.length,
                v1: contract.roomCapacity,
              })}
              {over && ` ${t('contracts:exceedsTheRoomCapacity')}`}
            </p>
            <div
              aria-hidden="true"
              className="h-2 overflow-hidden rounded-full bg-muted"
            >
              <div
                className={cn('h-full', over ? 'bg-destructive' : 'bg-primary')}
                style={{
                  width: `${contract.roomCapacity === 0 ? 0 : Math.min(100, (draft.occupants.length / contract.roomCapacity) * 100)}%`,
                }}
              />
            </div>
          </div>
          {editable && (
            <TenantPicker
              propertyId={propertyId}
              label={t('contracts:addPerson')}
              value=""
              excludeIds={people.map((person) => person.tenantId)}
              canCreate={context.can('tenant.manage')}
              createHref={tenantCreateHref(propertyId)}
              onChange={(tenantId, tenant) => {
                if (tenant)
                  addPerson({
                    tenantId,
                    fullName: tenant.fullName,
                    phone: tenant.phone,
                  });
              }}
            />
          )}
          {editable &&
            signsButDoesNotLive.map((person) => (
              <p
                key={person.tenantId}
                className="text-metadata text-muted-foreground"
              >
                {t('contracts:signsButDoesNotLiveValue', {
                  v0: person.fullName,
                })}
              </p>
            ))}
          {!editable && contract.status !== 'draft' && (
            <p className="text-metadata text-muted-foreground">
              {t('contracts:participantsAreLocked')}
            </p>
          )}
          {contract.status === 'draft' && contract.termsLocked && canManage && (
            <p className="text-metadata text-muted-foreground">
              {t('contracts:participantsLockedByDeposit')}
            </p>
          )}
        </Card>
      </div>

      {editable && (
        <form
          className="space-y-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          {stale && (
            <Alert variant="warning">
              <AlertTitle>{t('contracts:contractChangedTitle')}</AlertTitle>
              <AlertDescription>
                <p>{t('contracts:participantsChangedKeepOrReload')}</p>
                <Button
                  type="button"
                  className="mt-2"
                  variant="outline"
                  onClick={() => {
                    command.clearError();
                    reload();
                  }}
                >
                  {t('contracts:reloadAndDiscardChanges')}
                </Button>
              </AlertDescription>
            </Alert>
          )}
          {locked && (
            <Alert variant="warning">
              <AlertTitle>{t('contracts:participantsNotSaved')}</AlertTitle>
              <AlertDescription>
                <p>{t('contracts:participantsLockedByDeposit')}</p>
              </AlertDescription>
            </Alert>
          )}
          {eligibility.length > 0 && (
            <Alert variant="destructive">
              <AlertTitle>{t('contracts:participantsNotSaved')}</AlertTitle>
              <AlertDescription>
                <p>
                  {t('contracts:everyParticipantMustBeAnActiveLinkedTenant')}
                </p>
              </AlertDescription>
            </Alert>
          )}
          {error &&
            !stale &&
            !locked &&
            !eligibility.length &&
            (error.kind === 'lifecycle-conflict' ||
              error.kind === 'validation') && (
              <Alert variant="destructive">
                <AlertTitle>{t('contracts:participantsNotSaved')}</AlertTitle>
                <AlertDescription>
                  <p>
                    {error.fieldErrors.Occupants?.[0] ??
                      error.detail ??
                      error.title}
                  </p>
                </AlertDescription>
              </Alert>
            )}
          {saved && !changed && (
            <p role="status" className="text-body text-muted-foreground">
              {t('contracts:participantsSaved')}
            </p>
          )}
          <FormActionBar
            submitLabel={t('contracts:saveParticipants')}
            pending={command.busy}
            unchanged={!changed}
            disabledReason={
              over
                ? t('contracts:exceedsTheRoomCapacity')
                : earlyStart
                  ? t('contracts:plannedStartBeforeContractStart')
                  : undefined
            }
            onCancel={() => {
              command.clearError();
              setDraft(original);
            }}
          />
        </form>
      )}
    </div>
  );
};
