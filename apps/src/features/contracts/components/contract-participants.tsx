import { Star, X } from 'lucide-react';
import * as React from 'react';

import { PageSection } from '@/components/layouts';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DatePicker } from '@/components/ui/date-time-picker';
import { tenantCreateHref } from '@/features/tenants/tenant-reads';
import { formatDateTime } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useDirtyForm } from '@/lib/unsaved-changes';

import type { Contract } from '../api/contract-contracts';
import { useContractWriteCommand } from '../hooks/use-contract-command';
import { occupantStatusLabel } from '../lib/contract-labels';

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

/**
 * The members and the planned Occupants of a draft, saved as one full replace. A member
 * is not necessarily an Occupant, so the two lists are edited apart. The editor starts
 * from the server's copy and is rebuilt only when the Contract version changes.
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
  const language = useLanguage();
  const context = usePropertyContext();
  const command = useContractWriteCommand(propertyId, contract.id);

  const original = React.useMemo(() => initialDraft(contract), [contract]);
  const [draft, setDraft] = React.useState(original);
  const [saved, setSaved] = React.useState(false);
  const editable =
    contract.status === 'draft' && context.can('contract.manage');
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
  const memberIds = draft.members.map((member) => member.tenantId);
  const date = (value: string) =>
    formatDateTime(`${value}T00:00:00Z`, language, {
      dateStyle: 'medium',
      timeZone: 'UTC',
    });

  const addMember = (person: Person) =>
    setDraft((current) =>
      current.members.some((member) => member.tenantId === person.tenantId)
        ? current
        : { ...current, members: [...current.members, person] },
    );
  const addOccupant = (person: Person) =>
    setDraft((current) =>
      current.occupants.some((plan) => plan.person.tenantId === person.tenantId)
        ? current
        : {
            ...current,
            occupants: [
              ...current.occupants,
              { person, plannedStartDate: contract.startDate },
            ],
          },
    );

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

  const row = (
    person: Person,
    actions: React.ReactNode,
    extra?: React.ReactNode,
  ) => (
    <li
      key={person.tenantId}
      className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-md border p-3"
    >
      <div className="min-w-0">
        <p className="break-words text-body font-medium">{person.fullName}</p>
        {person.phone && (
          <p className="text-metadata text-muted-foreground">{person.phone}</p>
        )}
        {extra}
      </div>
      <div className="flex flex-wrap items-center gap-toolbar">{actions}</div>
    </li>
  );

  const picker = (
    label: string,
    onAdd: (person: Person) => void,
    exclude: readonly string[],
  ) =>
    editable && (
      <TenantPicker
        propertyId={propertyId}
        label={label}
        value=""
        excludeIds={exclude}
        canCreate={context.can('tenant.manage')}
        createHref={tenantCreateHref(propertyId)}
        onChange={(tenantId, tenant) => {
          if (tenant)
            onAdd({
              tenantId,
              fullName: tenant.fullName,
              phone: tenant.phone,
            });
        }}
      />
    );

  return (
    <div className="space-y-section">
      {!editable && contract.status !== 'draft' && (
        <p className="text-body text-muted-foreground">
          {t('contracts:participantsAreLocked')}
        </p>
      )}

      <Card className="min-w-0 p-card">
        <PageSection
          title={t('contracts:contractMembers')}
          description={t('contracts:contractMembersHelp')}
        >
          <div className="space-y-form border-t pt-form">
            <ul className="space-y-2">
              {draft.members
                .slice()
                .sort(
                  (a, b) =>
                    Number(b.tenantId === draft.primaryId) -
                    Number(a.tenantId === draft.primaryId),
                )
                .map((member) => {
                  const primary = member.tenantId === draft.primaryId;

                  return row(
                    member,
                    <>
                      {primary ? (
                        <span className="inline-flex items-center gap-1 text-metadata font-medium">
                          <Star aria-hidden="true" className="size-4" />
                          {t('contracts:primaryHolderMark')}
                        </span>
                      ) : (
                        editable && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setDraft((current) => ({
                                ...current,
                                primaryId: member.tenantId,
                              }))
                            }
                          >
                            {t('contracts:makePrimaryHolder')}
                          </Button>
                        )
                      )}
                      {editable && !primary && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={t('contracts:removeMemberValue', {
                            v0: member.fullName,
                          })}
                          onClick={() =>
                            setDraft((current) => ({
                              ...current,
                              members: current.members.filter(
                                (entry) => entry.tenantId !== member.tenantId,
                              ),
                            }))
                          }
                        >
                          <X aria-hidden="true" className="size-4" />
                        </Button>
                      )}
                    </>,
                  );
                })}
            </ul>
            {picker(t('contracts:addMember'), addMember, memberIds)}
          </div>
        </PageSection>
      </Card>

      <Card className="min-w-0 p-card">
        <PageSection
          title={t('contracts:plannedOccupants')}
          description={t('contracts:plannedOccupantsHelp')}
        >
          <div className="space-y-form border-t pt-form">
            <p
              role="status"
              className={
                over
                  ? 'text-body font-medium text-destructive-text'
                  : 'text-body text-muted-foreground'
              }
            >
              {t('contracts:occupantCountValueOfValue', {
                v0: draft.occupants.length,
                v1: contract.roomCapacity,
              })}
              {over && ` ${t('contracts:exceedsTheRoomCapacity')}`}
            </p>
            {draft.occupants.length === 0 && (
              <p className="text-body text-muted-foreground">
                {t('contracts:noPlannedOccupants')}
              </p>
            )}
            <ul className="space-y-2">
              {draft.occupants.map((plan) => {
                const stored = contract.occupants?.find(
                  (occupant) => occupant.tenantId === plan.person.tenantId,
                );

                return row(
                  plan.person,
                  <>
                    {editable ? (
                      <>
                        <DatePicker
                          label={t('contracts:plannedStartOfValue', {
                            v0: plan.person.fullName,
                          })}
                          name={`start-${plan.person.tenantId}`}
                          value={plan.plannedStartDate}
                          timeZone="Asia/Ho_Chi_Minh"
                          error={
                            plan.plannedStartDate < contract.startDate
                              ? t('contracts:plannedStartBeforeContractStart')
                              : undefined
                          }
                          onValueChange={(value) =>
                            setDraft((current) => ({
                              ...current,
                              occupants: current.occupants.map((entry) =>
                                entry.person.tenantId === plan.person.tenantId
                                  ? { ...entry, plannedStartDate: value }
                                  : entry,
                              ),
                            }))
                          }
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={t('contracts:removeOccupantValue', {
                            v0: plan.person.fullName,
                          })}
                          onClick={() =>
                            setDraft((current) => ({
                              ...current,
                              occupants: current.occupants.filter(
                                (entry) =>
                                  entry.person.tenantId !==
                                  plan.person.tenantId,
                              ),
                            }))
                          }
                        >
                          <X aria-hidden="true" className="size-4" />
                        </Button>
                      </>
                    ) : (
                      <span className="text-metadata text-muted-foreground">
                        {stored
                          ? `${occupantStatusLabel(stored.status, t)} · ${date(stored.startDate)}${stored.endDate ? ` – ${date(stored.endDate)}` : ''}`
                          : date(plan.plannedStartDate)}
                      </span>
                    )}
                  </>,
                );
              })}
            </ul>
            {picker(
              t('contracts:addOccupant'),
              addOccupant,
              draft.occupants.map((plan) => plan.person.tenantId),
            )}
          </div>
        </PageSection>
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
