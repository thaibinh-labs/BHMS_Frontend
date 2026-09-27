import { FallbackProps } from 'react-error-boundary';

import { Button } from '../ui/button';

type ErrorFallbackContentProps = {
  onRetry: () => void;
};

const ErrorFallbackContent = ({ onRetry }: ErrorFallbackContentProps) => (
  <div
    className="flex h-screen w-screen flex-col items-center justify-center gap-3 p-6 text-center"
    role="alert"
  >
    <h1 className="text-lg font-semibold">Đã xảy ra lỗi khi hiển thị Rentix</h1>
    <p className="max-w-md text-sm text-muted-foreground">
      Dữ liệu của bạn không được hiển thị trong thông báo này. Hãy thử lại hoặc
      tải lại trang.
    </p>
    <p className="text-xs text-muted-foreground">
      Mã tham chiếu: BHMS-RENDER-ERROR
    </p>
    <div className="flex gap-2">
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
);

export const MainErrorFallback = ({ resetErrorBoundary }: FallbackProps) => (
  <ErrorFallbackContent onRetry={resetErrorBoundary} />
);

export const RouteErrorFallback = () => (
  <ErrorFallbackContent onRetry={() => window.location.reload()} />
);
