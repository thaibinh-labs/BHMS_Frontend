import * as React from 'react';

import { Button } from '@/components/ui/button';
import {
  FormDialog,
  FormDialogBody,
  FormDialogFooter,
} from '@/components/ui/dialog';
import { useOptionalUnsavedChanges } from '@/lib/unsaved-changes';

const loadPasswordDialog = () =>
  import('@/features/users/components/own-password-dialog');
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
      title="Đổi mật khẩu"
      description={
        failed
          ? 'Không thể tải biểu mẫu. Tải lại trang để thử lại.'
          : 'Đang tải biểu mẫu đổi mật khẩu…'
      }
      close={close}
      restoreFocus={() => {
        if (!handingOff.current) restoreFocus?.();
      }}
    >
      <FormDialogBody>
        <p role={failed ? 'alert' : 'status'}>
          {failed ? 'Tải biểu mẫu thất bại.' : 'Đang tải…'}
        </p>
      </FormDialogBody>
      <FormDialogFooter>
        <Button type="button" variant="outline" onClick={close}>
          Hủy
        </Button>
        {failed && <Button onClick={reload}>Thử lại</Button>}
      </FormDialogFooter>
    </FormDialog>
  );
};
