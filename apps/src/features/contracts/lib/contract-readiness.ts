import type { Contract } from '../api/contract-contracts';

/** The detail tabs, in working order. The tab is a view choice, not a permission. */
export const contractTabs = [
  'tong-quan',
  'nguoi-tham-gia',
  'dieu-khoan',
  'tien-coc',
  'tep',
] as const;
export type ContractTab = (typeof contractTabs)[number];

/** 1 drafting, 2 waiting for the signature, 3 in force, 4 over (ended or cancelled). */
export type ContractStage = 1 | 2 | 3 | 4;

export type TaskId =
  | 'occupants'
  | 'capacity'
  | 'eligibility'
  | 'overlap'
  | 'billingDay'
  | 'chargeBasis'
  | 'agreedDeposit'
  | 'deposit'
  | 'room'
  | 'moveIn';

/**
 * done; open (still to do); blocked (stopped by something outside this Contract); later
 * (a task of a following stage, shown but not counted).
 */
export type TaskState = 'done' | 'open' | 'blocked' | 'later';

export type ContractTask = {
  id: TaskId;
  stage: 1 | 2 | 3;
  tab: ContractTab;
  state: TaskState;
  /** A task of the drafting stage that is open again after the submit: the draft must be reopened. */
  reopen: boolean;
};

export type ContractReadiness = {
  stage: ContractStage;
  tasks: ContractTask[];
  /** Open and blocked tasks per tab. The overview holds the task card itself, so it has none. */
  tabs: Partial<Record<ContractTab, { open: number; blocked: number }>>;
  canSubmit: boolean;
  canActivate: boolean;
};

const stageOf = (status: Contract['status']): ContractStage =>
  status === 'draft'
    ? 1
    : status === 'pending_signature'
      ? 2
      : status === 'active'
        ? 3
        : 4;

/**
 * Turns what the server reports (`activationBlockers`, `missingTerms`, the Room status)
 * into the tasks of the stage. The stage bar, the task card, the tab numbers and the
 * primary action all read this one list, so they cannot disagree. The rules stay on the
 * server; this only names where each one is fixed. A reader who cannot manage Contracts
 * keeps only the task they can do.
 */
export const contractReadiness = (
  contract: Pick<
    Contract,
    'status' | 'activationBlockers' | 'missingTerms' | 'roomStatus' | 'terms'
  >,
  canManage: boolean,
): ContractReadiness => {
  const stage = stageOf(contract.status);
  const blockers = new Set(contract.activationBlockers);
  const missing = new Set(contract.missingTerms);
  const agreed = contract.terms.agreedDepositAmount;
  const tasks: ContractTask[] = [];

  const add = (
    id: TaskId,
    taskStage: 1 | 2 | 3,
    tab: ContractTab,
    done: boolean,
    open: 'open' | 'blocked' = 'open',
  ) => {
    const state: TaskState = done ? 'done' : taskStage > stage ? 'later' : open;
    tasks.push({
      id,
      stage: taskStage,
      tab,
      state,
      reopen: stage === 2 && taskStage === 1 && state === 'open',
    });
  };

  if (stage === 1 || stage === 2) {
    add('occupants', 1, 'nguoi-tham-gia', !blockers.has('no_occupants'));
    add('capacity', 1, 'nguoi-tham-gia', !blockers.has('capacity_exceeded'));
    add(
      'eligibility',
      1,
      'nguoi-tham-gia',
      !blockers.has('participant_not_eligible'),
    );
    add('overlap', 1, 'nguoi-tham-gia', !blockers.has('stay_overlap'));
    add('billingDay', 1, 'dieu-khoan', !missing.has('BillingDay'));
    add('chargeBasis', 1, 'dieu-khoan', !missing.has('ChargeStartBasis'));
    add('agreedDeposit', 1, 'dieu-khoan', !missing.has('AgreedDepositAmount'));
    // A zero deposit needs no collection; an unset one is still unknown.
    if (agreed !== '0')
      add(
        'deposit',
        2,
        'tien-coc',
        agreed !== null && !blockers.has('deposit_required'),
      );
    add('room', 2, 'tong-quan', !blockers.has('room_not_available'), 'blocked');
  } else if (stage === 3) {
    add('moveIn', 3, 'tong-quan', contract.roomStatus !== 'pending_move_in');
  }

  const visible = canManage
    ? tasks
    : tasks.filter((task) => task.tab === 'tien-coc');
  const tabs: ContractReadiness['tabs'] = {};

  for (const task of visible) {
    if (task.tab === 'tong-quan') continue;
    if (task.state !== 'open' && task.state !== 'blocked') continue;
    const entry = (tabs[task.tab] ??= { open: 0, blocked: 0 });
    if (task.state === 'blocked') entry.blocked += 1;
    else entry.open += 1;
  }

  const unfinished = (from: 1 | 2) =>
    tasks.some(
      (task) =>
        task.stage <= from &&
        (task.state === 'open' || task.state === 'blocked'),
    );

  return {
    stage,
    tasks: visible,
    tabs,
    canSubmit: stage === 1 && !unfinished(1),
    canActivate: stage === 2 && !unfinished(2),
  };
};

/** Tasks the user still has to act on, for "Còn n việc". */
export const openTaskCount = (readiness: ContractReadiness) =>
  readiness.tasks.filter(
    (task) => task.state === 'open' || task.state === 'blocked',
  ).length;
