import * as React from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
  const guard = useOptionalUnsavedChanges();
  React.useEffect(() => {
    let active = true;
    setFailed(false);
    void load().then(
      ({ OwnPasswordDialog }) => {
        if (active) setComponent(() => OwnPasswordDialog);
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
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent
        onCloseAutoFocus={(event) => {
          if (restoreFocus) {
            event.preventDefault();
            window.requestAnimationFrame(restoreFocus);
          }
        }}
        onPointerDownOutside={(event) => event.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>Đổi mật khẩu</DialogTitle>
          <DialogDescription>
            {failed
              ? 'Không thể tải biểu mẫu. Thử lại sẽ tải lại trang; bản nháp chưa lưu cần được xác nhận trước.'
              : 'Đang tải biểu mẫu đổi mật khẩu…'}
          </DialogDescription>
        </DialogHeader>
        <p role={failed ? 'alert' : 'status'}>
          {failed ? 'Tải biểu mẫu thất bại.' : 'Đang tải…'}
        </p>
        <DialogFooter>
          <Button variant="secondary" onClick={close}>
            Hủy
          </Button>
          {failed && <Button onClick={reload}>Thử lại</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
