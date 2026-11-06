import { useTranslate } from '@/lib/i18n/instance';
import { cn } from '@/utils/cn';

const sizes = {
  sm: 'h-4 w-4',
  md: 'h-8 w-8',
  lg: 'h-16 w-16',
  xl: 'h-24 w-24',
};

const variants = {
  light: 'text-white',
  primary: 'text-muted-foreground',
};

export type SpinnerProps = {
  size?: keyof typeof sizes;
  variant?: keyof typeof variants;
  className?: string;
  label?: string;
};

export const Spinner = ({
  size = 'md',
  variant = 'primary',
  className = '',
  label: providedLabel,
}: SpinnerProps) => {
  const t = useTranslate();

  const label = providedLabel ?? t('app:loading');

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-label={label}
      role="img"
      className={cn('animate-spin', sizes[size], variants[variant], className)}
    >
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
};
