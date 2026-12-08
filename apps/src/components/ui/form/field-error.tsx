import { cn } from '@/utils/cn';

/** The one way a dialog or form shows a validation message; nothing renders without one. */
export const FieldError = ({
  message,
  id,
  className,
}: {
  message?: React.ReactNode;
  id?: string;
  className?: string;
}) =>
  message ? (
    <p
      id={id}
      role="alert"
      className={cn('text-metadata text-destructive-text', className)}
    >
      {message}
    </p>
  ) : null;
