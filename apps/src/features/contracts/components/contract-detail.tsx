import { useQuery } from '@tanstack/react-query';
import { Ban, LogIn, Pencil, PenLine, Power, Send, Undo2 } from 'lucide-react';
import * as React from 'react';
import { useSearchParams } from 'react-router';

import { StatusBadge } from '@/components/data-display';
import {
  EntitySummary,
  PageSection,
  PageShell,
  backToListAction,
} from '@/components/layouts';
import { QueryState } from '@/components/states';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatDateTime, formatRent } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';
import { cn } from '@/utils/cn';

import type { Contract } from '../api/contract-contracts';
import { contractKeys } from '../api/contract-keys';
import { contractsApi } from '../api/contracts';
import { useContractWriteCommand } from '../hooks/use-contract-command';
import {
  chargeStartBasisLabel,
  contractStatusLabel,
  contractStatusTone,
} from '../lib/contract-labels';
import { contractsHref } from '../lib/contract-links';
import {
  contractReadiness,
  contractTabs,
  openTaskCount,
  type ContractTab,
} from '../lib/contract-readiness';

import { ActivateDialog, MoveInDialog } from './contract-activation';
import { ContractDeposit } from './contract-deposit';
import { CancelDialog, CloseDialog } from './contract-ending';
import { ContractFiles } from './contract-files';
import { ContractOverview } from './contract-overview';
import { ContractParticipants } from './contract-participants';
import {
  ContractStageBar,
  ContractTaskCard,
  tabLabel,
} from './contract-progress';
import { ContractTermsEdit } from './contract-terms-edit';

const Section = ({
  title,
  children,
  className,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) => (
  <Card className={cn('min-w-0 p-card', className)}>
    <PageSection title={title}>
      <div className="border-t pt-form">{children}</div>
    </PageSection>
  </Card>
);

export const ContractDetail = ({
  propertyId,
  id,
}: {
  propertyId: string;
  id: string;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const { actor } = useSession();
  const context = usePropertyContext();
  const [params, setParams] = useSearchParams();
  const [editing, setEditing] = React.useState(false);
  const [dialog, setDialog] = React.useState<
    'activate' | 'move-in' | 'cancel' | 'close'
  >();
  const command = useContractWriteCommand(propertyId, id);

  const query = useQuery({
    queryKey: contractKeys.contract(actor, propertyId, id),
    queryFn: ({ signal }) => contractsApi.detail(propertyId, id, signal),
    enabled: context.can('contract.read'),
  });
  const contract = query.data;
  const canManage = context.can('contract.manage');

  const requested = params.get('tab');
  // The participants are left out of the response without contract.manage, so the tab is not offered.
  const offered = contractTabs.filter(
    (value) => value !== 'nguoi-tham-gia' || contract?.members !== undefined,
  );
  const tab: ContractTab =
    offered.find((value) => value === requested) ?? 'tong-quan';
  const selectTab = (next: string) =>
    setParams(
      (current) => {
        const copy = new URLSearchParams(current);
        if (next === 'tong-quan') copy.delete('tab');
        else copy.set('tab', next);

        return copy;
      },
      { replace: true },
    );

  const money = (amount: string) => formatRent(amount, language);
  const date = (value: string) =>
    formatDateTime(`${value}T00:00:00Z`, language, {
      dateStyle: 'medium',
      timeZone: 'UTC',
    });
  const instant = (value: string) =>
    formatDateTime(value, language, {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Asia/Ho_Chi_Minh',
    });

  const fact = (
    label: string,
    value: React.ReactNode | null | undefined,
    wide = false,
  ) =>
    value === undefined ? null : (
      <div className={cn('min-w-0 space-y-1', wide && 'sm:col-span-2')}>
        <dt className="text-metadata text-muted-foreground">{label}</dt>
        <dd className="min-w-0 whitespace-pre-line text-body font-medium [overflow-wrap:anywhere]">
          {value ?? (
            <span className="font-normal text-muted-foreground">
              <span aria-hidden="true">—</span>
              <span className="sr-only">{t('contracts:notProvided')}</span>
            </span>
          )}
        </dd>
      </div>
    );
  const facts = (children: React.ReactNode) => (
    <dl className="grid gap-x-form gap-y-2 sm:grid-cols-2">{children}</dl>
  );

  const holder = (value: Contract) => {
    const primary = value.members?.find((member) => member.isPrimary);

    // A reader without contract.manage gets the phone only.
    return primary
      ? [primary.fullName, primary.phone].filter(Boolean).join(' · ')
      : value.primaryHolderPhone;
  };

  const editable = contract?.status === 'draft' && canManage;
  const readiness = contract
    ? contractReadiness(contract, canManage)
    : undefined;
  const tasksLeft = readiness ? openTaskCount(readiness) : 0;

  const run = async (kind: 'submit' | 'revise') => {
    if (!contract) return;
    const outcome = await command.run({ kind, version: contract.version });
    if (outcome?.error) void query.refetch();
  };

  const writeError = command.error;

  /** Open tasks as a warning number (red when blocked); files as a plain count. */
  const tabCount = (value: ContractTab) => {
    const entry = readiness?.tabs[value];
    if (entry && (entry.blocked > 0 || entry.open > 0))
      return (
        <Badge variant={entry.blocked > 0 ? 'destructive' : 'warning'}>
          {entry.blocked + entry.open}
          <span className="sr-only"> {t('contracts:tasksLeftSr')}</span>
        </Badge>
      );
    if (value === 'tep' && contract && contract.attachments.length > 0)
      return <Badge variant="secondary">{contract.attachments.length}</Badge>;

    return null;
  };

  // A Contract with no task left says where it stands and why, instead of a list.
  const stageNote =
    contract?.status === 'active'
      ? t('contracts:infoInForce', {
          v0: date(
            contract.movedInOn ?? contract.signedOn ?? contract.startDate,
          ),
        })
      : contract?.status === 'ended' && contract.actualEndDate
        ? t('contracts:infoEnded', { v0: date(contract.actualEndDate) })
        : contract?.status === 'cancelled' && contract.cancelledAt
          ? t('contracts:infoCancelled', { v0: instant(contract.cancelledAt) })
          : null;
  const reason = contract?.closureReason ?? contract?.cancelReason;
  const reasonNote = reason ? t('contracts:infoReason', { v0: reason }) : null;

  return (
    <PageShell
      title={contract?.code ?? t('contracts:contractDetails')}
      headingPresentation="hidden"
      contentWidth="wide"
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: t('contracts:contracts'), href: contractsHref(propertyId) },
        { label: contract?.code ?? t('contracts:contractDetails') },
      ]}
      actions={[
        backToListAction(contractsHref(propertyId), t),
        ...(contract && canManage && contract.status === 'draft'
          ? [
              {
                id: 'submit',
                kind: 'command' as const,
                label: t('contracts:submitForSignature'),
                shortLabel: t('contracts:submitForSignature'),
                icon: <Send aria-hidden="true" />,
                priority: 'primary' as const,
                pending: command.busy,
                disabledReason: !readiness?.canSubmit
                  ? t('contracts:submitDisabledTasksLeft', { v0: tasksLeft })
                  : undefined,
                onSelect: () => void run('submit'),
              },
            ]
          : []),
        ...(contract && canManage && contract.status === 'pending_signature'
          ? [
              {
                id: 'activate',
                kind: 'command' as const,
                label: t('contracts:signAndActivate'),
                shortLabel: t('contracts:signAndActivate'),
                icon: <PenLine aria-hidden="true" />,
                priority: 'primary' as const,
                pending: command.busy,
                // Never the only guard: the server rechecks every condition.
                disabledReason: !readiness?.canActivate
                  ? t('contracts:activateDisabledTasksLeft', { v0: tasksLeft })
                  : undefined,
                onSelect: () => setDialog('activate'),
              },
              {
                id: 'revise',
                kind: 'command' as const,
                label: t('contracts:backToDraft'),
                shortLabel: t('contracts:backToDraft'),
                icon: <Undo2 aria-hidden="true" />,
                pending: command.busy,
                onSelect: () => void run('revise'),
              },
            ]
          : []),
        ...(contract &&
        canManage &&
        contract.status === 'active' &&
        contract.roomStatus === 'pending_move_in'
          ? [
              {
                id: 'move-in',
                kind: 'command' as const,
                label: t('contracts:confirmMoveIn'),
                shortLabel: t('contracts:confirmMoveIn'),
                icon: <LogIn aria-hidden="true" />,
                priority: 'primary' as const,
                onSelect: () => setDialog('move-in'),
              },
            ]
          : []),
        ...(contract &&
        canManage &&
        (contract.status === 'draft' || contract.status === 'pending_signature')
          ? [
              {
                id: 'cancel',
                kind: 'command' as const,
                label: t('contracts:cancelContract'),
                shortLabel: t('contracts:cancelContract'),
                icon: <Ban aria-hidden="true" />,
                tone: 'destructive' as const,
                onSelect: () => setDialog('cancel'),
              },
            ]
          : []),
        ...(contract && canManage && contract.status === 'active'
          ? [
              {
                id: 'close',
                kind: 'command' as const,
                label: t('contracts:closeContract'),
                shortLabel: t('contracts:closeContract'),
                icon: <Power aria-hidden="true" />,
                tone: 'destructive' as const,
                onSelect: () => setDialog('close'),
              },
            ]
          : []),
      ]}
    >
      <QueryState
        pending={query.isPending}
        error={query.error}
        retry={() => void query.refetch()}
      />
      {contract && dialog === 'activate' && (
        <ActivateDialog
          propertyId={propertyId}
          contract={contract}
          close={() => setDialog(undefined)}
          reload={() => void query.refetch()}
        />
      )}
      {contract && dialog === 'cancel' && (
        <CancelDialog
          propertyId={propertyId}
          contract={contract}
          close={() => setDialog(undefined)}
          reload={() => void query.refetch()}
          onOpenTab={selectTab}
        />
      )}
      {contract && dialog === 'close' && (
        <CloseDialog
          propertyId={propertyId}
          contract={contract}
          close={() => setDialog(undefined)}
          reload={() => void query.refetch()}
        />
      )}
      {contract && dialog === 'move-in' && (
        <MoveInDialog
          propertyId={propertyId}
          contract={contract}
          close={() => setDialog(undefined)}
          reload={() => void query.refetch()}
        />
      )}
      {contract && (
        <div className="space-y-section">
          <EntitySummary
            name={contract.code}
            status={
              <>
                <StatusBadge
                  label={contractStatusLabel(contract.status, t)}
                  tone={contractStatusTone(contract.status)}
                />
                {contract.status === 'active' &&
                  contract.roomStatus === 'pending_move_in' && (
                    <StatusBadge
                      label={t('contracts:waitingForMoveInShort')}
                      tone="warning"
                    />
                  )}
              </>
            }
            metadata={[
              t('contracts:roomValue', { v0: contract.roomCode }),
              holder(contract),
              `${date(contract.startDate)}${contract.plannedEndDate ? ` – ${date(contract.plannedEndDate)}` : ''}`,
            ]
              .filter(Boolean)
              .join(' · ')}
          />

          {readiness && (
            <ContractStageBar contract={contract} readiness={readiness} />
          )}
          {writeError && (
            <Alert
              variant={
                writeError.kind === 'validation' ? 'destructive' : 'warning'
              }
            >
              <AlertTitle>{t('contracts:actionNotCompleted')}</AlertTitle>
              <AlertDescription>
                {writeError.kind === 'concurrency-conflict' ? (
                  <>
                    <p>{t('contracts:contractChangedDescription')}</p>
                    <Button
                      type="button"
                      className="mt-2"
                      variant="outline"
                      onClick={() => {
                        command.clearError();
                        void query.refetch();
                      }}
                    >
                      {t('contracts:reload')}
                    </Button>
                  </>
                ) : writeError.kind === 'validation' &&
                  Object.keys(writeError.fieldErrors).length ? (
                  <ul className="list-disc space-y-1 pl-5">
                    {Object.values(writeError.fieldErrors)
                      .flat()
                      .map((message) => (
                        <li key={message}>{message}</li>
                      ))}
                  </ul>
                ) : (
                  <p>{writeError.detail ?? writeError.title}</p>
                )}
              </AlertDescription>
            </Alert>
          )}

          <Tabs value={tab} onValueChange={selectTab}>
            <TabsList aria-label={t('contracts:contractSections')}>
              {offered.map((value) => (
                <TabsTrigger key={value} value={value} className="gap-2">
                  {tabLabel(value, t)}
                  {tabCount(value)}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="tong-quan" className="space-y-section">
              {readiness &&
                (readiness.stage <= 2 ||
                (readiness.stage === 3 && tasksLeft > 0) ? (
                  <ContractTaskCard
                    propertyId={propertyId}
                    contract={contract}
                    readiness={readiness}
                    busy={command.busy}
                    onOpenTab={selectTab}
                    onReopen={() => void run('revise')}
                    footer={
                      readiness.stage === 1 && canManage ? (
                        <p className="text-metadata text-muted-foreground">
                          {t('contracts:draftOrderHint')}
                        </p>
                      ) : undefined
                    }
                  />
                ) : (
                  stageNote && (
                    <Alert variant="default">
                      <AlertDescription>
                        <p>{stageNote}</p>
                        {reasonNote && <p>{reasonNote}</p>}
                      </AlertDescription>
                    </Alert>
                  )
                ))}
              <ContractOverview
                propertyId={propertyId}
                contract={contract}
                holder={holder(contract) ?? null}
                onOpenTab={selectTab}
              />
            </TabsContent>

            <TabsContent value="dieu-khoan" className="space-y-section">
              {editing && editable ? (
                <ContractTermsEdit
                  propertyId={propertyId}
                  contract={contract}
                  done={() => setEditing(false)}
                  reload={() => void query.refetch()}
                />
              ) : (
                <Section title={t('contracts:terms')}>
                  {editable && (
                    <div className="mb-form flex flex-wrap items-center gap-toolbar">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setEditing(true)}
                      >
                        <Pencil aria-hidden="true" className="size-4" />
                        {t('contracts:editTerms')}
                      </Button>
                    </div>
                  )}
                  {contract.termsLocked && editable && (
                    <p className="mb-form text-body text-muted-foreground">
                      {t('contracts:lockedByDeposit')}
                    </p>
                  )}
                  {facts(
                    <>
                      {fact(
                        t('contracts:rentAmount'),
                        money(contract.terms.rentAmount),
                      )}
                      {fact(
                        t('contracts:billingCycle'),
                        t('contracts:monthly'),
                      )}
                      {fact(
                        t('contracts:billingDay'),
                        contract.terms.billingDay?.toString() ?? null,
                      )}
                      {fact(
                        t('contracts:chargeStartBasis'),
                        contract.terms.chargeStartBasis
                          ? chargeStartBasisLabel(
                              contract.terms.chargeStartBasis,
                              t,
                            )
                          : null,
                      )}
                      {fact(
                        t('contracts:agreedDeposit'),
                        contract.terms.agreedDepositAmount === null
                          ? null
                          : money(contract.terms.agreedDepositAmount),
                      )}
                      {fact(
                        t('contracts:textTerms'),
                        contract.terms.textTerms,
                        true,
                      )}
                      {fact(t('contracts:note'), contract.terms.note, true)}
                    </>,
                  )}
                </Section>
              )}
            </TabsContent>
            {offered.includes('nguoi-tham-gia') && (
              <TabsContent value="nguoi-tham-gia">
                <ContractParticipants
                  propertyId={propertyId}
                  contract={contract}
                  onOpenTab={selectTab}
                  reload={() => void query.refetch()}
                />
              </TabsContent>
            )}
            <TabsContent value="tien-coc">
              <ContractDeposit
                propertyId={propertyId}
                contract={contract}
                reload={() => void query.refetch()}
              />
            </TabsContent>
            <TabsContent value="tep">
              <ContractFiles
                propertyId={propertyId}
                contract={contract}
                reload={() => void query.refetch()}
              />
            </TabsContent>
          </Tabs>
        </div>
      )}
    </PageShell>
  );
};
