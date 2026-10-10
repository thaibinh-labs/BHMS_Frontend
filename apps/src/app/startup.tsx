import * as React from 'react';

import { RecoveryLayout } from '@/components/layouts/recovery-layout';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

export type StartupInitializer = () => Promise<void | undefined>;

type AppStartupProps = {
  children: React.ReactNode;
  initialize: StartupInitializer;
};

export const StartupLoading = () => (
  <RecoveryLayout title="Đang khởi động BHMS…">
    <div
      className="flex flex-col items-center gap-4"
      role="status"
      aria-busy="true"
      aria-label="Đang khởi động BHMS…"
    >
      <Spinner size="xl" />
      <span className="sr-only">Đang khởi động BHMS…</span>
    </div>
  </RecoveryLayout>
);

type StartupFailureProps = {
  onRetry: () => void;
};

export const StartupFailure = ({ onRetry }: StartupFailureProps) => (
  <RecoveryLayout title="Không thể khởi động BHMS">
    <div className="flex flex-col items-center gap-4 text-center" role="alert">
      <p className="max-w-md text-sm text-muted-foreground">
        Dịch vụ khởi động ứng dụng chưa sẵn sàng. Vui lòng thử lại hoặc tải lại
        trang.
      </p>
      <p className="text-xs text-muted-foreground">
        Mã tham chiếu: BHMS-STARTUP-ERROR
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button onClick={onRetry}>Thử lại</Button>
        <Button
          onClick={() => window.location.reload()}
          type="button"
          variant="outline"
        >
          Tải lại trang
        </Button>
      </div>
    </div>
  </RecoveryLayout>
);

export const AppStartup = ({ children, initialize }: AppStartupProps) => {
  const [attempt, setAttempt] = React.useState(0);
  const [status, setStatus] = React.useState<'loading' | 'ready' | 'failed'>(
    'loading',
  );

  React.useEffect(() => {
    let active = true;
    setStatus('loading');

    initialize()
      .then(() => {
        if (active) setStatus('ready');
      })
      .catch(() => {
        if (active) setStatus('failed');
      });

    return () => {
      active = false;
    };
  }, [attempt, initialize]);

  if (status === 'loading') return <StartupLoading />;
  if (status === 'failed')
    return <StartupFailure onRetry={() => setAttempt((value) => value + 1)} />;

  return <>{children}</>;
};
