import * as React from 'react';

/** Recovery refreshes reads only; a committed creation is never sent again. */
export const useHierarchyRecovery = (
  command: {
    recover: () => Promise<void>;
    isRecovering: boolean;
    refreshFailed: boolean;
  },
  close?: () => void,
) => {
  const [attempted, setAttempted] = React.useState(false);
  React.useEffect(() => {
    if (attempted && !command.isRecovering && !command.refreshFailed) close?.();
  }, [attempted, command.isRecovering, command.refreshFailed, close]);
  return async () => {
    await command.recover();
    setAttempted(true);
  };
};
