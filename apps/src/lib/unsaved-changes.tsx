import { Undo2 } from 'lucide-react';
import * as React from 'react';
import { useBlocker } from 'react-router';

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { confirmationFooterClassName } from '@/components/ui/dialog';
import { useTranslate } from '@/lib/i18n/instance';

type Entry = {
  dirty: boolean;
  busy: boolean;
};
export type NavigationLocation = {
  pathname: string;
  search: string;
  hash: string;
};
type PreserveNavigation = (
  current: NavigationLocation,
  next: NavigationLocation,
) => boolean;
type Guard = {
  register: (id: string, entry: Entry | null) => void;
  preserveNavigation: (
    id: string,
    predicate: PreserveNavigation | null,
  ) => void;
  requestAction: (
    action: () => void,
    options?: {
      afterDialogClose?: boolean;
    },
  ) => void;
  approved: (action: () => void) => void;
};

const Context = React.createContext<Guard | null>(null);

export const UnsavedChangesProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const t = useTranslate();

  const [entries, setEntries] = React.useState<Record<string, Entry>>({});
  const currentEntries = React.useRef<Record<string, Entry>>({});
  const [action, setAction] = React.useState<{
    run: () => void;
    afterDialogClose: boolean;
  } | null>(null);
  const afterDialogClose = React.useRef<(() => void) | null>(null);
  const bypass = React.useRef(false);
  const preserved = React.useRef(new Map<string, PreserveNavigation>());

  const busy = Object.values(entries).some((entry) => entry.busy);
  const dirty = Object.values(entries).some((entry) => entry.dirty);

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      !bypass.current &&
      Object.values(currentEntries.current).some(
        (entry) => entry.dirty || entry.busy,
      ) &&
      !Array.from(preserved.current.values()).some((allow) =>
        allow(currentLocation, nextLocation),
      ),
  );
  const preserveNavigation = React.useCallback(
    (id: string, predicate: PreserveNavigation | null) => {
      if (predicate) preserved.current.set(id, predicate);
      else preserved.current.delete(id);
    },
    [],
  );
  const register = React.useCallback((id: string, entry: Entry | null) => {
    const next = { ...currentEntries.current };
    if (entry) next[id] = entry;
    else delete next[id];
    // Event callbacks must see registration before the provider's next render.
    currentEntries.current = next;
    setEntries(next);
  }, []);
  const approved = React.useCallback((callback: () => void) => {
    bypass.current = true;
    callback();
    queueMicrotask(() => {
      bypass.current = false;
    });
  }, []);

  React.useEffect(() => {
    if (!dirty && !busy) return undefined;

    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', beforeUnload);

    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [dirty, busy]);

  const cancel = () => {
    setAction(null);
    if (blocker.state === 'blocked') blocker.reset();
  };

  return (
    <Context.Provider
      value={{
        register,
        preserveNavigation,
        approved,
        requestAction: (callback, options) => {
          if (
            Object.values(currentEntries.current).some(
              (entry) => entry.dirty || entry.busy,
            )
          )
            setAction({
              run: callback,
              afterDialogClose: options?.afterDialogClose ?? false,
            });
          else callback();
        },
      }}
    >
      {children}
      <AlertDialog
        open={Boolean(action) || blocker.state === 'blocked'}
        onOpenChange={(open) => {
          if (!open) cancel();
        }}
      >
        <AlertDialogContent
          onCloseAutoFocus={(event) => {
            const pending = afterDialogClose.current;
            if (!pending) return;
            event.preventDefault();
            afterDialogClose.current = null;
            // Finish releasing this focus scope before closing the underlying dialog.
            window.requestAnimationFrame(() => approved(pending));
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>
              {busy
                ? t('common:savingChanges')
                : t('common:discardUnsavedChanges')}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {busy
                ? t('common:waitForTheRequestToFinishBeforeLeavingThePage')
                : t('common:unsavedChangesWillBeDiscardedIfYouContinue')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className={confirmationFooterClassName}>
            <AlertDialogCancel asChild>
              <Button type="button" variant="secondary" onClick={cancel}>
                {t('common:stay')}
              </Button>
            </AlertDialogCancel>
            <Button
              variant="destructive"
              icon={<Undo2 aria-hidden="true" className="size-4" />}
              disabled={busy}
              onClick={() => {
                const pending = action;
                setAction(null);
                if (blocker.state === 'blocked') blocker.proceed();
                else if (pending?.afterDialogClose)
                  afterDialogClose.current = pending.run;
                else if (pending) approved(pending.run);
              }}
            >
              {t('common:discardChanges')}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Context.Provider>
  );
};

export const useOptionalUnsavedChanges = () => React.useContext(Context);

/** Only mounted editors can exempt navigation that preserves their complete draft. */
export const usePreservedNavigation = (predicate: PreserveNavigation) => {
  const register = React.useContext(Context)?.preserveNavigation;

  const id = React.useId();

  React.useEffect(() => {
    register?.(id, predicate);

    return () => register?.(id, null);
  }, [register, id, predicate]);
};

export const useDirtyForm = (dirty: boolean, busy = false) => {
  const register = React.useContext(Context)?.register;

  const id = React.useId();

  React.useLayoutEffect(() => {
    register?.(id, { dirty, busy });

    return () => register?.(id, null);
  }, [register, id, dirty, busy]);
};
