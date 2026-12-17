// @vitest-environment node
import { activationBlockerValues } from '../api/contract-contracts';

import { contractReadiness, openTaskCount } from './contract-readiness';

const base: Record<string, unknown> = {
  status: 'draft',
  activationBlockers: [] as string[],
  missingTerms: [] as string[],
  roomStatus: 'available',
  terms: { agreedDepositAmount: '3200000' },
};
const make = (overrides: Record<string, unknown>) =>
  ({ ...base, ...overrides }) as never;
const state = (readiness: ReturnType<typeof contractReadiness>, id: string) =>
  readiness.tasks.find((task) => task.id === id)?.state;

describe('contractReadiness', () => {
  test('a draft with no occupant and open terms cannot be submitted', () => {
    const readiness = contractReadiness(
      make({
        activationBlockers: ['deposit_required', 'no_occupants'],
        missingTerms: ['BillingDay'],
      }),
      true,
    );

    expect(readiness.stage).toBe(1);
    expect(readiness.canSubmit).toBe(false);
    expect(state(readiness, 'occupants')).toBe('open');
    expect(state(readiness, 'billingDay')).toBe('open');
    // The deposit belongs to the next stage, so the draft is not told to do it yet.
    expect(state(readiness, 'deposit')).toBe('later');
    expect(readiness.tabs).toEqual({
      'nguoi-tham-gia': { open: 1, blocked: 0 },
      'dieu-khoan': { open: 1, blocked: 0 },
    });
  });

  test('a complete draft can be submitted even though the deposit is not collected', () => {
    const readiness = contractReadiness(
      make({ activationBlockers: ['deposit_required'] }),
      true,
    );

    expect(readiness.canSubmit).toBe(true);
    expect(readiness.tabs).toEqual({});
  });

  test('a pending Contract counts the deposit and blocks on a Room that is not free', () => {
    const waiting = contractReadiness(
      make({
        status: 'pending_signature',
        activationBlockers: ['room_not_available', 'deposit_required'],
      }),
      true,
    );

    expect(waiting.canActivate).toBe(false);
    expect(state(waiting, 'room')).toBe('blocked');
    expect(waiting.tabs['tien-coc']).toEqual({ open: 1, blocked: 0 });
    expect(openTaskCount(waiting)).toBe(2);
  });

  test('a participant problem after the submit asks to reopen the draft', () => {
    const readiness = contractReadiness(
      make({
        status: 'pending_signature',
        activationBlockers: ['participant_not_eligible'],
      }),
      true,
    );

    const task = readiness.tasks.find((item) => item.id === 'eligibility');
    expect(task).toMatchObject({ state: 'open', reopen: true });
  });

  test('a zero deposit has no deposit task and a missing one is still unknown', () => {
    const none = contractReadiness(
      make({ terms: { agreedDepositAmount: '0' } }),
      true,
    );
    const unset = contractReadiness(
      make({ terms: { agreedDepositAmount: null } as never }),
      true,
    );

    expect(state(none, 'deposit')).toBeUndefined();
    expect(state(unset, 'deposit')).toBe('later');
  });

  test('a ready pending Contract can be activated', () => {
    const readiness = contractReadiness(
      make({ status: 'pending_signature' }),
      true,
    );

    expect(readiness.canActivate).toBe(true);
    expect(openTaskCount(readiness)).toBe(0);
  });

  test('an active Contract waits for the move-in only while the Room is pending', () => {
    const waiting = contractReadiness(
      make({ status: 'active', roomStatus: 'pending_move_in' }),
      true,
    );
    const living = contractReadiness(
      make({ status: 'active', roomStatus: 'occupied' }),
      true,
    );

    expect(state(waiting, 'moveIn')).toBe('open');
    expect(state(living, 'moveIn')).toBe('done');
  });

  test('an ended or cancelled Contract has no tasks', () => {
    expect(contractReadiness(make({ status: 'ended' }), true)).toMatchObject({
      stage: 4,
      tasks: [],
    });
    expect(
      contractReadiness(make({ status: 'cancelled' }), true).tasks,
    ).toEqual([]);
  });

  test('a reader who cannot manage Contracts keeps only the deposit task', () => {
    const readiness = contractReadiness(
      make({
        status: 'pending_signature',
        activationBlockers: ['deposit_required', 'no_occupants'],
      }),
      false,
    );

    expect(readiness.tasks.map((task) => task.id)).toEqual(['deposit']);
    expect(readiness.tabs).toEqual({ 'tien-coc': { open: 1, blocked: 0 } });
  });

  test('every blocker the server can list opens a task, so none is silently dropped', () => {
    for (const blocker of activationBlockerValues) {
      const readiness = contractReadiness(
        make({ status: 'pending_signature', activationBlockers: [blocker] }),
        true,
      );

      expect([blocker, openTaskCount(readiness)]).toEqual([blocker, 1]);
    }
  });
});
