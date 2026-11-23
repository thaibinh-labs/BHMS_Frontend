import { Pencil, Trash2, UserPlus } from 'lucide-react';
import * as React from 'react';

import {
  DataTable,
  StatusBadge,
  TableActionButton,
  type DataTableColumn,
} from '@/components/data-display';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { cn } from '@/utils/cn';

import type { Contract } from '../api/contract-contracts';
import { occupantStatusLabel } from '../lib/contract-labels';
import {
  listPeople,
  peopleOfContract,
  planOf,
  roleOf,
  type Person,
} from '../lib/contract-people';
import { useContractFormat } from '../lib/use-contract-format';

import {
  AddPeopleDialog,
  EditPersonDialog,
  RemovePersonDialog,
} from './participant-dialogs';

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase();

type Dialog = { kind: 'add' } | { kind: 'edit' | 'remove'; id: string };

/**
 * The people of a draft in one table. A person has a role in the Contract (primary holder,
 * co-tenant, or neither) and may live in the Room; the two are kept apart as the API does
 * (`members` and `occupants`). Every change is its own modal and its own save: the modal
 * applies it to the server's copy and sends the full list with the Contract version.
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
  const [dialog, setDialog] = React.useState<Dialog>();

  const people = React.useMemo(() => peopleOfContract(contract), [contract]);
  const list = listPeople(people);
  const canManage = context.can('contract.manage');
  // A standing deposit locks the people, so the tab says so instead of failing on save.
  const editable =
    contract.status === 'draft' && canManage && !contract.termsLocked;
  const count = people.occupants.length;
  const over = count > contract.roomCapacity;
  const doesNotLiveButSigns = list.filter(
    (person) =>
      !planOf(people, person.tenantId) &&
      roleOf(people, person.tenantId) === 'co',
  );
  const target =
    dialog && 'id' in dialog
      ? list.find((person) => person.tenantId === dialog.id)
      : undefined;
  const close = () => setDialog(undefined);
  const shared = { propertyId, contract, people, close, reload };

  const columns: DataTableColumn<Person>[] = [
    {
      id: 'person',
      header: t('contracts:personColumn'),
      cell: (person) => (
        <div className="flex min-w-0 items-center gap-3">
          <Avatar aria-hidden="true">
            <AvatarFallback>{initialsOf(person.fullName)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="break-words font-medium">{person.fullName}</p>
            {person.phone && (
              <p className="text-metadata text-muted-foreground">
                {person.phone}
              </p>
            )}
          </div>
        </div>
      ),
    },
    {
      id: 'role',
      header: t('contracts:roleColumn'),
      cell: (person) => {
        const role = roleOf(people, person.tenantId);

        return role === 'primary' ? (
          <StatusBadge
            label={t('contracts:primaryHolderMark')}
            tone="information"
          />
        ) : role === 'co' ? (
          <StatusBadge label={t('contracts:coTenantRole')} />
        ) : (
          <StatusBadge label={t('contracts:occupantOnly')} tone="outline" />
        );
      },
    },
    {
      id: 'lives',
      header: t('contracts:livesColumn'),
      cell: (person) => {
        const plan = planOf(people, person.tenantId);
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
          : t('contracts:livesFromValue', {
              v0: format.date(plan?.plannedStartDate ?? contract.startDate),
            });
      },
    },
  ];

  return (
    <div className="space-y-section">
      {dialog?.kind === 'add' && <AddPeopleDialog {...shared} />}
      {dialog?.kind === 'edit' && target && (
        <EditPersonDialog {...shared} person={target} />
      )}
      {dialog?.kind === 'remove' && target && (
        <RemovePersonDialog {...shared} person={target} />
      )}

      <Card className="min-w-0 space-y-form p-card">
        <div className="flex flex-wrap items-center justify-between gap-form">
          <div className="min-w-48 space-y-1">
            <p
              role="status"
              className={cn(
                'tabular-nums',
                over && 'font-medium text-destructive-text',
              )}
            >
              {t('contracts:occupantCountValueOfValue', {
                v0: count,
                v1: contract.roomCapacity,
              })}
              {over && ` ${t('contracts:exceedsTheRoomCapacity')}`}
            </p>
            <div
              aria-hidden="true"
              className="h-2 w-48 max-w-full overflow-hidden rounded-full bg-muted"
            >
              <div
                className={cn('h-full', over ? 'bg-destructive' : 'bg-primary')}
                style={{
                  width: `${contract.roomCapacity === 0 ? 0 : Math.min(100, (count / contract.roomCapacity) * 100)}%`,
                }}
              />
            </div>
          </div>
          {editable && (
            <Button type="button" onClick={() => setDialog({ kind: 'add' })}>
              <UserPlus aria-hidden="true" className="size-4" />
              {t('contracts:addPerson')}
            </Button>
          )}
        </div>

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

        <DataTable
          label={t('contracts:participants')}
          data={list}
          columns={columns}
          getRowId={(person) => person.tenantId}
          rowActions={
            editable
              ? (person) => (
                  <div className="flex justify-end">
                    <TableActionButton
                      icon={Pencil}
                      label={t('contracts:editPersonValue', {
                        v0: person.fullName,
                      })}
                      tooltip={t('contracts:editPerson')}
                      onClick={() =>
                        setDialog({ kind: 'edit', id: person.tenantId })
                      }
                    />
                    {person.tenantId !== people.primaryId && (
                      <TableActionButton
                        icon={Trash2}
                        tone="destructive"
                        label={t('contracts:removePersonValue', {
                          v0: person.fullName,
                        })}
                        tooltip={t('contracts:removePerson')}
                        onClick={() =>
                          setDialog({ kind: 'remove', id: person.tenantId })
                        }
                      />
                    )}
                  </div>
                )
              : undefined
          }
        />

        {editable &&
          doesNotLiveButSigns.map((person) => (
            <p
              key={person.tenantId}
              className="text-metadata text-muted-foreground"
            >
              {t('contracts:signsButDoesNotLiveValue', { v0: person.fullName })}
            </p>
          ))}
      </Card>
    </div>
  );
};
