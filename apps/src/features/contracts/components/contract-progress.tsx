import { CircleAlert, CircleCheck, CircleDashed, CircleX } from 'lucide-react';
import * as React from 'react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { standaloneLinkDecoration } from '@/components/ui/link';
import { useTranslate } from '@/lib/i18n/instance';
import type { Translate } from '@/lib/i18n/resources';
import { cn } from '@/utils/cn';

import type { Contract } from '../api/contract-contracts';
import { useRoomContracts } from '../hooks/use-room-contracts';
import { contractDetailHref } from '../lib/contract-links';
import {
  openTaskCount,
  type ContractReadiness,
  type ContractTab,
  type ContractTask,
  type TaskState,
} from '../lib/contract-readiness';

export const tabLabel = (tab: ContractTab, t: Translate) => {
  switch (tab) {
    case 'tong-quan':
      return t('contracts:overview');
    case 'nguoi-tham-gia':
      return t('contracts:participants');
    case 'dieu-khoan':
      return t('contracts:terms');
    case 'tien-coc':
      return t('contracts:deposit');
    case 'tep':
      return t('contracts:files');
  }
};

const taskLabel = (task: ContractTask, contract: Contract, t: Translate) => {
  switch (task.id) {
    case 'occupants':
      return t('contracts:taskOccupants');
    case 'capacity':
      return t('contracts:taskCapacity', { v0: contract.roomCapacity });
    case 'eligibility':
      return t('contracts:taskEligibility');
    case 'overlap':
      return t('contracts:taskOverlap');
    case 'billingDay':
      return t('contracts:taskBillingDay');
    case 'chargeBasis':
      return t('contracts:taskChargeBasis');
    case 'agreedDeposit':
      return t('contracts:taskAgreedDeposit');
    case 'deposit':
      return t('contracts:taskDeposit');
    case 'room':
      return task.state === 'done'
        ? t('contracts:taskRoomFree', { v0: contract.roomCode })
        : t('contracts:taskRoomNotFree', { v0: contract.roomCode });
    case 'moveIn':
      return t('contracts:taskMoveIn');
  }
};

const stateIcon: Record<TaskState, React.ReactNode> = {
  done: (
    <CircleCheck aria-hidden="true" className="size-5 shrink-0 text-success" />
  ),
  open: (
    <CircleAlert aria-hidden="true" className="size-5 shrink-0 text-warning" />
  ),
  blocked: (
    <CircleX aria-hidden="true" className="size-5 shrink-0 text-destructive" />
  ),
  later: (
    <CircleDashed
      aria-hidden="true"
      className="size-5 shrink-0 text-muted-foreground"
    />
  ),
};

const stateText = (state: TaskState, t: Translate) =>
  state === 'done'
    ? t('contracts:taskDone')
    : state === 'later'
      ? t('contracts:taskLater')
      : state === 'blocked'
        ? t('contracts:taskBlocked')
        : t('contracts:taskOpen');

/**
 * Four stages in working order. A cancelled Contract stops the bar with its own mark,
 * because it can be cancelled from the drafting or the signing stage.
 */
export const ContractStageBar = ({
  contract,
  readiness,
}: {
  contract: Contract;
  readiness: ContractReadiness;
}) => {
  const t = useTranslate();
  const cancelled = contract.status === 'cancelled';
  const open = openTaskCount(readiness);
  const names = [
    t('contracts:stageDrafting'),
    t('contracts:stageAwaitingSignature'),
    t('contracts:stageInForce'),
    cancelled ? t('contracts:stageCancelled') : t('contracts:stageOver'),
  ];

  const detail = (index: number) => {
    const stage = index + 1;
    if (cancelled) return '';
    if (readiness.stage > stage) return t('contracts:stageDone');
    if (readiness.stage < stage) return '';
    if (stage === 4) return '';
    if (stage === 3)
      return contract.roomStatus === 'pending_move_in'
        ? t('contracts:roomPendingMoveIn')
        : t('contracts:stageLiving');

    return open > 0
      ? t('contracts:stageTasksLeft', { v0: open })
      : t('contracts:stageReady');
  };

  return (
    <ol
      aria-label={t('contracts:contractStages')}
      className="grid min-w-0 gap-3 rounded-card border bg-card p-card sm:grid-cols-4"
    >
      {names.map((name, index) => {
        const stage = index + 1;
        const done = !cancelled && readiness.stage > stage;
        const current = !cancelled && readiness.stage === stage;
        const stopped = cancelled && index === 3;

        return (
          <li
            key={name}
            aria-current={current ? 'step' : undefined}
            className="flex min-w-0 items-start gap-2"
          >
            <span
              aria-hidden="true"
              className={cn(
                'flex size-6 shrink-0 items-center justify-center rounded-full border-2 text-metadata font-semibold',
                done && 'border-success bg-success text-card',
                current && 'border-primary text-primary',
                stopped && 'border-destructive bg-destructive text-card',
                !done && !current && !stopped && 'text-muted-foreground',
              )}
            >
              {done ? '✓' : stopped ? '✕' : stage}
            </span>
            <span className="min-w-0">
              <span
                className={cn(
                  'block text-body font-medium',
                  current && 'text-primary',
                  !done && !current && !stopped && 'text-muted-foreground',
                )}
              >
                {name}
              </span>
              <span className="block text-metadata text-muted-foreground">
                {detail(index)}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
};

/** The Room task names the Contract that holds the Room, so the user can go and look at it. */
const HoldingContract = ({
  propertyId,
  contract,
}: {
  propertyId: string;
  contract: Contract;
}) => {
  const t = useTranslate();
  const { items } = useRoomContracts(propertyId, contract.roomId);
  const holding = items.find(
    (item) => item.status === 'active' && item.id !== contract.id,
  );
  if (!holding) return null;

  return (
    <Link
      className={`inline-flex min-h-touch items-center text-metadata font-medium text-primary ${standaloneLinkDecoration}`}
      to={contractDetailHref(propertyId, holding.id)}
    >
      {t('contracts:openContractValue', { v0: holding.code })}
    </Link>
  );
};

/**
 * What is left to do in the stage and where. It replaces the separate warnings: each row
 * is one task, with the tab that fixes it, and the stage's primary action sits in the
 * footer. Tasks of the next stage are shown muted and are not counted.
 */
export const ContractTaskCard = ({
  propertyId,
  contract,
  readiness,
  busy,
  onOpenTab,
  onReopen,
  footer,
}: {
  propertyId: string;
  contract: Contract;
  readiness: ContractReadiness;
  busy: boolean;
  onOpenTab: (tab: ContractTab) => void;
  onReopen: () => void;
  footer?: React.ReactNode;
}) => {
  const t = useTranslate();
  const open = openTaskCount(readiness);
  const stageTasks = readiness.tasks.filter(
    (task) => task.stage <= readiness.stage,
  );
  const nextTasks = readiness.tasks.filter(
    (task) => task.stage > readiness.stage,
  );
  const groups = [
    { key: 'now', tasks: stageTasks },
    { key: 'next', tasks: nextTasks },
  ].filter((group) => group.tasks.length > 0);
  if (groups.length === 0) return null;

  return (
    <Card className="min-w-0 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/40 px-card py-3">
        <h2 className="text-section-title">{t('contracts:tasksToDo')}</h2>
        <p className="text-metadata text-muted-foreground">
          {open > 0
            ? t('contracts:tasksLeft', { v0: open })
            : t('contracts:allTasksDone')}
        </p>
      </div>
      {groups.map((group) => (
        <div key={group.key}>
          <p className="px-card pt-3 text-metadata font-semibold uppercase tracking-wide text-muted-foreground">
            {group.key === 'now'
              ? t('contracts:tasksOfThisStage')
              : t('contracts:tasksOfTheNextStage')}
          </p>
          <ul>
            {group.tasks.map((task) => (
              <li
                key={task.id}
                className="flex min-w-0 flex-wrap items-center gap-3 px-card py-2"
              >
                {stateIcon[task.state]}
                <div className="min-w-0 flex-1 basis-56">
                  <p
                    className={cn(
                      'text-body',
                      task.state === 'later' && 'text-muted-foreground',
                    )}
                  >
                    {taskLabel(task, contract, t)}
                    <span className="sr-only">
                      {' '}
                      — {stateText(task.state, t)}
                    </span>
                  </p>
                  <p className="text-metadata text-muted-foreground">
                    {tabLabel(task.tab, t)}
                  </p>
                </div>
                {task.state === 'blocked' && task.id === 'room' && (
                  <HoldingContract
                    propertyId={propertyId}
                    contract={contract}
                  />
                )}
                {(task.state === 'open' || task.state === 'blocked') &&
                  task.tab !== 'tong-quan' && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        task.reopen ? onReopen() : onOpenTab(task.tab)
                      }
                    >
                      {task.reopen
                        ? t('contracts:backToDraft')
                        : t('contracts:goToTabValue', {
                            v0: tabLabel(task.tab, t),
                          })}
                    </Button>
                  )}
              </li>
            ))}
          </ul>
        </div>
      ))}
      {footer && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t px-card py-3">
          {footer}
        </div>
      )}
    </Card>
  );
};
