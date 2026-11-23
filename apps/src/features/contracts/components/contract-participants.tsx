import { X } from 'lucide-react';
import * as React from 'react';

import { StatusBadge } from '@/components/data-display';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { DatePicker } from '@/components/ui/date-time-picker';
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

const columns =
  'sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.2fr)_2.5rem]';

/**
 * The people of a draft in one table, saved as one full replace. A person has a role in
 * the Contract (primary holder, co-tenant, or neither) and may live in the Room; the
 * table keeps those two apart as the API does (`members` and `occupants`). The editor
 * starts from the server's copy and is rebuilt only when the Contract version changes.
 */
export const ContractParticipants = ({
  propertyId,
  contract,
  onOpenTab,
  reload,
}: {
  propertyId: string;
  contract: Contract;
  onOpenTab: (tab: string) => void;
  reload: () => void;
}) => {
  const t = useTranslate();
  const format = useContractFormat();
  const context = usePropertyContext();
  const command = useContractWriteCommand(propertyId, contract.id);

  const original = React.useMemo(() => initialDraft(contract), [contract]);
  const [draft, setDraft] = React.useState(original);
  const [saved, setSaved] = React.useState(false);
  const canManage = context.can('contract.manage');
  // A standing deposit locks the people, so the table says so instead of failing on save.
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

  const update = (change: (current: Draft) => Draft) => setDraft(change);

  // A new person lives in the Room and does not sign; the roles are set on the row.
  const addPerson = (person: Person) =>
    update((current) =>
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
  const makePrimary = (person: Person) =>
    update((current) => ({
      ...current,
      primaryId: person.tenantId,
      members: current.members.some((m) => m.tenantId === person.tenantId)
        ? current.members
        : [...current.members, person],
    }));
  const setCoTenant = (person: Person, on: boolean) =>
    update((current) => ({
      ...current,
      members: on
        ? [...current.members, person]
        : current.members.filter((m) => m.tenantId !== person.tenantId),
    }));
  const setLives = (person: Person, on: boolean) =>
    update((current) => ({
      ...current,
      occupants: on
        ? [
            ...current.occupants,
            { person, plannedStartDate: contract.startDate },
          ]
        : current.occupants.filter(
            (plan) => plan.person.tenantId !== person.tenantId,
          ),
    }));
  const setStart = (person: Person, value: string) =>
    update((current) => ({
      ...current,
      occupants: current.occupants.map((plan) =>
        plan.person.tenantId === person.tenantId
          ? { ...plan, plannedStartDate: value }
          : plan,
      ),
    }));
  const remove = (person: Person) =>
    update((current) => ({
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
    (person) =>
      !lives(person.tenantId) &&
      (person.tenantId === draft.primaryId || isMember(person.tenantId)),
  );

  const roleCell = (person: Person) => {
    const primary = person.tenantId === draft.primaryId;
    if (!editable)
      return primary ? (
        <StatusBadge
          label={t('contracts:primaryHolderMark')}
          tone="information"
        />
      ) : isMember(person.tenantId) ? (
        <StatusBadge label={t('contracts:coTenantRole')} />
      ) : (
        <span className="text-metadata text-muted-foreground">
          {t('contracts:occupantOnly')}
        </span>
      );

    return (
      <div className="space-y-1">
        <label className="flex min-h-touch items-center gap-2 text-body">
          <input
            type="radio"
            name="primary-holder"
            className="size-4 accent-primary"
            checked={primary}
            aria-label={t('contracts:primaryHolderOfValue', {
              v0: person.fullName,
            })}
            onChange={() => makePrimary(person)}
          />
          {t('contracts:primaryHolderMark')}
        </label>
        {!primary && (
          <label className="flex min-h-touch items-center gap-2 text-body">
            <Checkbox
              checked={isMember(person.tenantId)}
              aria-label={t('contracts:coTenantOfValue', {
                v0: person.fullName,
              })}
              onCheckedChange={(on) => setCoTenant(person, on === true)}
            />
            {t('contracts:coTenantRole')}
          </label>
        )}
      </div>
    );
  };

  const livesCell = (person: Person) => {
    const plan = lives(person.tenantId);

    if (!editable) {
      const stored = contract.occupants?.find(
        (occupant) => occupant.tenantId === person.tenantId,
      );
      if (!plan && !stored)
        return (
          <span className="text-metadata text-muted-foreground">
            {t('contracts:doesNotLive')}
          </span>
        );

      return (
        <span className="text-body">
          {stored
            ? `${occupantStatusLabel(stored.status, t)} · ${format.date(stored.startDate)}${stored.endDate ? ` – ${format.date(stored.endDate)}` : ''}`
            : format.date(plan?.plannedStartDate ?? contract.startDate)}
        </span>
      );
    }

    return (
      <div className="space-y-1">
        <label className="flex min-h-touch items-center gap-2 text-body">
          <Checkbox
            checked={Boolean(plan)}
            aria-label={t('contracts:livesInTheRoomOfValue', {
              v0: person.fullName,
            })}
            onCheckedChange={(on) => setLives(person, on === true)}
          />
          {t('contracts:livesInTheRoom')}
        </label>
        {plan && (
          <DatePicker
            label={t('contracts:plannedStartOfValue', { v0: person.fullName })}
            name={`start-${person.tenantId}`}
            value={plan.plannedStartDate}
            timeZone="Asia/Ho_Chi_Minh"
            error={
              plan.plannedStartDate < contract.startDate
                ? t('contracts:plannedStartBeforeContractStart')
                : undefined
            }
            onValueChange={(value) => setStart(person, value)}
          />
        )}
      </div>
    );
  };

  return (
    <div className="space-y-section">
      {!editable && contract.status !== 'draft' && (
        <p className="text-body text-muted-foreground">
          {t('contracts:participantsAreLocked')}
        </p>
      )}
      {contract.status === 'draft' && contract.termsLocked && canManage && (
        <Alert variant="default">
          <AlertDescription>
            <p>{t('contracts:participantsLockedByDeposit')}</p>
            <Button
              type="button"
              className="mt-2"
              variant="outline"
              onClick={() => onOpenTab('tien-coc')}
            >
              {t('contracts:openTheDepositTab')}
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <Card className="min-w-0 space-y-form p-card">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-form">
          <div className="min-w-0 space-y-1">
            <h2 className="text-section-title">
              {t('contracts:participants')}
            </h2>
            <p
              role="status"
              className={cn(
                'text-body tabular-nums',
                over
                  ? 'font-medium text-destructive-text'
                  : 'text-muted-foreground',
              )}
            >
              {t('contracts:occupantCountValueOfValue', {
                v0: draft.occupants.length,
                v1: contract.roomCapacity,
              })}
              {over && ` ${t('contracts:exceedsTheRoomCapacity')}`}
            </p>
          </div>
          {editable && (
            <div className="w-full sm:w-72">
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
            </div>
          )}
        </div>

        <div
          aria-hidden="true"
          className={cn(
            'hidden gap-form border-b pb-2 text-metadata font-medium text-muted-foreground sm:grid',
            columns,
          )}
        >
          <span>{t('contracts:personColumn')}</span>
          <span>{t('contracts:roleColumn')}</span>
          <span>{t('contracts:livesColumn')}</span>
          <span />
        </div>
        <ul>
          {people.map((person) => {
            const primary = person.tenantId === draft.primaryId;

            return (
              <li
                key={person.tenantId}
                className={cn(
                  'grid min-w-0 items-start gap-x-form gap-y-2 border-b py-3 last:border-b-0',
                  columns,
                )}
              >
                <div className="min-w-0">
                  <p className="break-words text-body font-medium">
                    {person.fullName}
                  </p>
                  {person.phone && (
                    <p className="text-metadata text-muted-foreground">
                      {person.phone}
                    </p>
                  )}
                </div>
                <div className="min-w-0">{roleCell(person)}</div>
                <div className="min-w-0">{livesCell(person)}</div>
                <div className="flex justify-end">
                  {editable && !primary && (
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
              </li>
            );
          })}
        </ul>
        {editable &&
          signsButDoesNotLive.map((person) => (
            <p
              key={person.tenantId}
              className="text-metadata text-muted-foreground"
            >
              {t('contracts:signsButDoesNotLiveValue', { v0: person.fullName })}
            </p>
          ))}
      </Card>

      {editable && (
        <>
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
                <Button
                  type="button"
                  className="mt-2"
                  variant="outline"
                  onClick={() => onOpenTab('tien-coc')}
                >
                  {t('contracts:openTheDepositTab')}
                </Button>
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
          <div className="flex flex-wrap gap-toolbar">
            <Button
              type="button"
              isLoading={command.busy}
              disabled={
                command.busy ||
                !changed ||
                over ||
                earlyStart ||
                !draft.primaryId
              }
              onClick={() => void save()}
            >
              {t('contracts:saveParticipants')}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={command.busy || !changed}
              onClick={() => {
                command.clearError();
                setDraft(original);
              }}
            >
              {t('common:cancel')}
            </Button>
          </div>
        </>
      )}
    </div>
  );
};
