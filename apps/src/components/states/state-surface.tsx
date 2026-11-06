import {
  AlertCircle,
  Ban,
  CircleAlert,
  Inbox,
  RefreshCw,
  ServerCrash,
} from 'lucide-react';
import * as React from 'react';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { ApiError } from '@/lib/api-error';
import { cn } from '@/utils/cn';

type StateSurfaceProps = React.HTMLAttributes<HTMLDivElement> & {
  title: string;
  description: string;
  referenceCode?: string;
  action?: React.ReactNode;
  icon: React.ReactNode;
};

const StateSurface = ({
  title,
  description,
  referenceCode,
  action,
  icon,
  className,
  ...props
}: StateSurfaceProps) => (
  <section
    className={cn(
      'flex min-h-48 flex-col items-center justify-center rounded-card border bg-card p-card text-center',
      className,
    )}
    {...props}
  >
    <div className="mb-3 text-muted-foreground">{icon}</div>
    <h2 className="text-base font-semibold">{title}</h2>
    <p className="mt-1 max-w-md text-sm text-muted-foreground">{description}</p>
    {referenceCode && (
      <p className="mt-2 text-xs text-muted-foreground">
        Mã tham chiếu: {referenceCode}
      </p>
    )}
    {action && <div className="mt-4">{action}</div>}
  </section>
);

export const LoadingState = ({
  label = 'Đang tải dữ liệu…',
  className,
}: {
  label?: string;
  className?: string;
}) => (
  <div
    aria-label={label}
    aria-busy="true"
    aria-live="polite"
    role="status"
    className={cn('space-y-3 rounded-card border bg-card p-5', className)}
  >
    <span className="sr-only">{label}</span>
    <Skeleton className="h-5 w-40" />
    <Skeleton className="h-4 w-full" />
    <Skeleton className="h-4 w-4/5" />
  </div>
);
export const EmptyState = ({
  title = 'Chưa có dữ liệu',
  description = 'Không có dữ liệu phù hợp để hiển thị.',
  action,
  className,
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) => (
  <StateSurface
    title={title}
    description={description}
    action={action}
    className={className}
    icon={<Inbox className="size-8" aria-hidden="true" />}
  />
);
export type ErrorKind = 'validation' | 'authorization' | 'conflict' | 'system';
const errorCopy: Record<
  ErrorKind,
  { title: string; description: string; code: string; icon: React.ReactNode }
> = {
  validation: {
    title: 'Cần kiểm tra lại thông tin',
    description:
      'Một hoặc nhiều trường chưa hợp lệ. Hãy cập nhật các trường được đánh dấu và thử lại.',
    code: 'BHMS-VALIDATION',
    icon: <CircleAlert className="size-8" aria-hidden="true" />,
  },
  authorization: {
    title: 'Không có quyền thực hiện',
    description: 'Tài khoản hiện tại không có quyền cho thao tác này.',
    code: 'BHMS-AUTHORIZATION',
    icon: <Ban className="size-8" aria-hidden="true" />,
  },
  conflict: {
    title: 'Dữ liệu đã thay đổi',
    description:
      'Bản ghi đã được cập nhật bởi người khác. Hãy tải lại để xem dữ liệu mới nhất.',
    code: 'BHMS-CONFLICT',
    icon: <RefreshCw className="size-8" aria-hidden="true" />,
  },
  system: {
    title: 'Không thể hoàn tất yêu cầu',
    description: 'Hệ thống chưa thể xử lý yêu cầu. Hãy thử lại sau.',
    code: 'BHMS-SYSTEM',
    icon: <ServerCrash className="size-8" aria-hidden="true" />,
  },
};

export const ErrorState = ({
  kind = 'system',
  onRetry,
  className,
}: {
  kind?: ErrorKind;
  onRetry?: () => void;
  className?: string;
}) => {
  const copy = errorCopy[kind];

  return (
    <StateSurface
      {...copy}
      className={className}
      action={
        onRetry && (
          <Button type="button" onClick={onRetry} variant="outline">
            Thử lại
          </Button>
        )
      }
    />
  );
};

/**
 * Translates only the normalized ApiError contract into a safe UI state.
 * Raw server ProblemDetails content is never rendered by this component.
 */
export const ApiErrorState = ({
  error,
  onRetry,
  className,
}: {
  error: ApiError;
  onRetry?: () => void;
  className?: string;
}) => {
  if (error.kind === 'forbidden')
    return <ForbiddenState className={className} />;
  if (error.kind === 'not-found')
    return (
      <EmptyState
        title="Không tìm thấy dữ liệu"
        description="Dữ liệu không tồn tại hoặc không còn trong phạm vi truy cập."
        className={className}
      />
    );

  if (error.kind === 'rate-limited')
    return (
      <StateSurface
        role="alert"
        className={className}
        title="Bạn thao tác quá nhanh"
        description={
          error.retryAfterSeconds !== undefined
            ? `Hãy chờ ${error.retryAfterSeconds} giây trước khi thử lại.`
            : 'Hãy chờ một lúc trước khi thử lại.'
        }
        icon={<CircleAlert className="size-8" aria-hidden="true" />}
      />
    );

  if (
    error.kind === 'duplicate-conflict' ||
    error.kind === 'lifecycle-conflict' ||
    error.kind === 'duplicate-or-lifecycle-conflict'
  ) {
    const duplicate = error.kind === 'duplicate-conflict';
    const lifecycle = error.kind === 'lifecycle-conflict';

    return (
      <StateSurface
        role="alert"
        className={className}
        title={
          duplicate
            ? 'Dữ liệu đã tồn tại'
            : lifecycle
              ? 'Trạng thái không cho phép thao tác'
              : 'Không thể hoàn tất thay đổi'
        }
        description={
          duplicate
            ? 'Thông tin bị trùng. Hãy kiểm tra và cập nhật thông tin.'
            : lifecycle
              ? 'Kiểm tra trạng thái hiện tại trước khi tiếp tục.'
              : 'Kiểm tra dữ liệu và trạng thái hiện tại trước khi tiếp tục.'
        }
        icon={<CircleAlert className="size-8" aria-hidden="true" />}
      />
    );
  }

  const kind: ErrorKind =
    error.kind === 'validation'
      ? 'validation'
      : error.kind === 'concurrency-conflict'
        ? 'conflict'
        : 'system';

  return <ErrorState className={className} kind={kind} onRetry={onRetry} />;
};

export const ForbiddenState = ({
  title = 'Không có quyền truy cập',
  description = 'Bạn không có capability cần thiết để xem nội dung này.',
  className,
}: {
  title?: string;
  description?: string;
  className?: string;
}) => (
  <StateSurface
    title={title}
    description={description}
    className={className}
    role="alert"
    icon={<Ban className="size-8" aria-hidden="true" />}
  />
);
export const UnavailableState = ({
  title = 'Chưa sẵn sàng',
  description = 'Chức năng này sẽ được mở khi có hợp đồng API và feature gate tương ứng.',
  className,
}: {
  title?: string;
  description?: string;
  className?: string;
}) => (
  <StateSurface
    title={title}
    description={description}
    className={className}
    icon={<AlertCircle className="size-8" aria-hidden="true" />}
  />
);
export const InlineValidationState = ({
  children,
}: {
  children: React.ReactNode;
}) => (
  <p className="mt-1 text-sm font-medium text-destructive-text" role="alert">
    {children}
  </p>
);
