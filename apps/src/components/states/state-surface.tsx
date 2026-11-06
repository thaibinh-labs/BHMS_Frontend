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
import { translate, useTranslate } from '@/lib/i18n/instance';
import type { Translate } from '@/lib/i18n/resources';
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
}: StateSurfaceProps) => {
  const t = useTranslate();

  return (
    <section
      className={cn(
        'flex min-h-48 flex-col items-center justify-center rounded-card border bg-card p-card text-center',
        className,
      )}
      {...props}
    >
      <div className="mb-3 text-muted-foreground">{icon}</div>
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">
        {description}
      </p>
      {referenceCode && (
        <p className="mt-2 text-xs text-muted-foreground">
          {t('common:reference') + ' '}
          {referenceCode}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </section>
  );
};

export const LoadingState = ({
  label: providedLabel,
  className,
}: {
  label?: string;
  className?: string;
}) => {
  const t = useTranslate();

  const label = providedLabel ?? t('common:loadingData');

  return (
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
};

export const EmptyState = ({
  title: providedTitle,
  description: providedDescription,
  action,
  className,
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) => {
  const t = useTranslate();

  const title = providedTitle ?? t('common:noDataYet');
  const description =
    providedDescription ?? t('common:noMatchingDataToDisplay');

  return (
    <StateSurface
      title={title}
      description={description}
      action={action}
      className={className}
      icon={<Inbox className="size-8" aria-hidden="true" />}
    />
  );
};

export type ErrorKind = 'validation' | 'authorization' | 'conflict' | 'system';

const errorCopy = (
  t: Translate = translate,
): Record<
  ErrorKind,
  {
    title: string;
    description: string;
    code: string;
    icon: React.ReactNode;
  }
> => ({
  validation: {
    title: t('common:reviewYourInformation'),
    description: t('common:oneOrMoreFieldsAreInvalidUpdateTheMarkedFields'),
    code: 'BHMS-VALIDATION',
    icon: <CircleAlert className="size-8" aria-hidden="true" />,
  },
  authorization: {
    title: t('common:actionNotPermitted'),
    description: t('common:yourAccountDoesNotHavePermissionForThisAction'),
    code: 'BHMS-AUTHORIZATION',
    icon: <Ban className="size-8" aria-hidden="true" />,
  },
  conflict: {
    title: t('common:dataHasChanged'),
    description: t('common:someoneElseUpdatedThisRecordReloadToSeeTheLatest'),
    code: 'BHMS-CONFLICT',
    icon: <RefreshCw className="size-8" aria-hidden="true" />,
  },
  system: {
    title: t('common:couldNotCompleteRequest'),
    description: t('common:theRequestCouldNotBeProcessedTryAgainLater'),
    code: 'BHMS-SYSTEM',
    icon: <ServerCrash className="size-8" aria-hidden="true" />,
  },
});

export const ErrorState = ({
  kind = 'system',
  onRetry,
  className,
}: {
  kind?: ErrorKind;
  onRetry?: () => void;
  className?: string;
}) => {
  const t = useTranslate();

  const copy = errorCopy(t)[kind];

  return (
    <StateSurface
      {...copy}
      className={className}
      action={
        onRetry && (
          <Button type="button" onClick={onRetry} variant="outline">
            {t('common:tryAgain')}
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
  const t = useTranslate();

  if (error.kind === 'forbidden')
    return <ForbiddenState className={className} />;
  if (error.kind === 'not-found')
    return (
      <EmptyState
        title={t('common:dataNotFound')}
        description={t('common:theDataDoesNotExistOrIsOutsideYourAccess')}
        className={className}
      />
    );
  if (error.kind === 'rate-limited')
    return (
      <StateSurface
        role="alert"
        className={className}
        title={t('common:tooManyRequests')}
        description={
          error.retryAfterSeconds !== undefined
            ? t('common:waitValueSecondsBeforeRetrying', {
                v0: error.retryAfterSeconds,
              })
            : t('common:waitAMomentBeforeRetrying')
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
            ? t('common:dataAlreadyExists')
            : lifecycle
              ? t('common:currentStatusPreventsThisAction')
              : t('common:couldNotCompleteChange')
        }
        description={
          duplicate
            ? t('common:duplicateInformationReviewAndUpdateTheInformation')
            : lifecycle
              ? t('common:checkTheCurrentStatusBeforeContinuing')
              : t('common:checkTheDataAndCurrentStatusBeforeContinuing')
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
  title: providedTitle,
  description: providedDescription,
  className,
}: {
  title?: string;
  description?: string;
  className?: string;
}) => {
  const t = useTranslate();

  const title = providedTitle ?? t('common:accessDenied');
  const description =
    providedDescription ??
    t('common:youDoNotHaveTheCapabilityRequiredToViewThis');

  return (
    <StateSurface
      title={title}
      description={description}
      className={className}
      role="alert"
      icon={<Ban className="size-8" aria-hidden="true" />}
    />
  );
};

export const UnavailableState = ({
  title: providedTitle,
  description: providedDescription,
  className,
}: {
  title?: string;
  description?: string;
  className?: string;
}) => {
  const t = useTranslate();

  const title = providedTitle ?? t('common:notAvailableYet');
  const description =
    providedDescription ??
    t('common:thisFeatureWillBeAvailableWhenItsAPIContractAnd');

  return (
    <StateSurface
      title={title}
      description={description}
      className={className}
      icon={<AlertCircle className="size-8" aria-hidden="true" />}
    />
  );
};

export const InlineValidationState = ({
  children,
}: {
  children: React.ReactNode;
}) => (
  <p className="mt-1 text-sm font-medium text-destructive-text" role="alert">
    {children}
  </p>
);
