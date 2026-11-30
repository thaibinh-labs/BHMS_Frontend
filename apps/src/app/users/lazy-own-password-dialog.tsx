import * as React from 'react';

import { Button } from '@/components/ui/button';
import {
  FormDialog,
  FormDialogBody,
  FormDialogFooter,
} from '@/components/ui/dialog';
import { loadNamespaces, useTranslate } from '@/lib/i18n/instance';
import { useOptionalUnsavedChanges } from '@/lib/unsaved-changes';

const loadPasswordDialog = () =>
  Promise.all([
    import('@/features/users/components/own-password-dialog'),
    loadNamespaces(['users']),
  ]).then(([module]) => module);

type PasswordDialog = Awaited<
  ReturnType<typeof loadPasswordDialog>
>['OwnPasswordDialog'];

/** Retry by reloading: browsers may cache a rejected dynamic import for this page. */
export const LazyOwnPasswordDialog = ({
  close,
  restoreFocus,
  load = loadPasswordDialog,
  reloadPage = () => window.location.reload(),
}: {
  close: () => void;
  restoreFocus?: () => void;
  load?: typeof loadPasswordDialog;
  reloadPage?: () => void;
}) => {
  const t = useTranslate();

  const [Component, setComponent] = React.useState<PasswordDialog | null>(null);
  const [failed, setFailed] = React.useState(false);
  const handingOff = React.useRef(false);

  const guard = useOptionalUnsavedChanges();

  React.useEffect(() => {
    let active = true;
    setFailed(false);
    void load().then(
      ({ OwnPasswordDialog }) => {
        if (active) {
          handingOff.current = true;
          setComponent(() => OwnPasswordDialog);
        }
      },
      () => {
        if (active) setFailed(true);
      },
    );

    return () => {
      active = false;
    };
  }, [load]);

  if (Component) return <Component close={close} restoreFocus={restoreFocus} />;

  const reload = () => {
    if (guard) guard.requestAction(reloadPage);
    else reloadPage();
  };

  return (
    <FormDialog
      title={t('common:changePassword')}
      description={
        failed
          ? t('app:couldNotLoadTheFormReloadThePageToRetry')
          : t('app:loadingPasswordChangeForm')
      }
      close={close}
      restoreFocus={() => {
        if (!handingOff.current) restoreFocus?.();
      }}
    >
      <FormDialogBody>
        <p role={failed ? 'alert' : 'status'}>
          {failed ? t('app:failedToLoadForm') : t('app:loading')}
        </p>
      </FormDialogBody>
      <FormDialogFooter>
        <Button type="button" variant="outline" onClick={close}>
          {t('common:cancel')}
        </Button>
        {failed && <Button onClick={reload}>{t('common:tryAgain')}</Button>}
      </FormDialogFooter>
    </FormDialog>
  );
};
