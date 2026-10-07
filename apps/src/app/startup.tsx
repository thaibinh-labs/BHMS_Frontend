import * as React from 'react';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

export type StartupInitializer = () => Promise<void | undefined>;

type AppStartupProps = {
  children: React.ReactNode;
  initialize: StartupInitializer;
};

export const StartupLoading = () => (
  <div className="flex min-h-screen items-center justify-center bg-brand-gradient p-4 sm:p-6">
    <div
      className="recovery-surface flex flex-col items-center gap-4"
      role="status"
    >
      <Spinner size="xl" />
      <p>Đang khởi động BHMS…</p>
    </div>
  </div>
);

type StartupFailureProps = {
  onRetry: () => void;
};

export const StartupFailure = ({ onRetry }: StartupFailureProps) => (
  <div className="flex min-h-screen items-center justify-center bg-brand-gradient p-4 sm:p-6">
    <div
      className="recovery-surface flex flex-col items-center gap-4 text-center"
      role="alert"
    >
      <h1 className="text-lg font-semibold">Không thể khởi động BHMS</h1>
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
  </div>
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
