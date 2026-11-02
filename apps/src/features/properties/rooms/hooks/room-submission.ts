/** Committed phases retain the identity and ID required for read-only recovery. */
export type RoomSubmission =
  | { phase: 'draft' | 'submitting' }
  | {
      phase: 'synchronizing' | 'committed-recovery' | 'complete';
      id: string;
      identity: string;
    };
