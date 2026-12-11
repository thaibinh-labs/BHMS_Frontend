import { ChevronDown } from 'lucide-react';
import * as React from 'react';

import { Button } from '@/components/ui/button';
import { useTranslate } from '@/lib/i18n/instance';
import { cn } from '@/utils/cn';

type FilterBarProps = Omit<
  React.ComponentProps<'form'>,
  'children' | 'onSubmit' | 'aria-label'
> & {
  /** Names the search form for assistive technology. */
  label: string;
  onSubmit: () => void;
  /** Shows the clear button; leave it false while no filter is set. */
  filtered?: boolean;
  onClear: () => void;
  /** False when every field applies as it changes, so a search button would do nothing. */
  submittable?: boolean;
  /** The primary fields, at most four. */
  children: React.ReactNode;
  /** Rarely used fields, collapsed until asked for or while one of them has a value. */
  advanced?: React.ReactNode;
  /** How many of the `advanced` fields have a value. */
  advancedCount?: number;
  /** A validation message for the whole form. */
  error?: string;
  /** The id of the error line, for a field's `aria-describedby`. */
  errorId?: string;
};

/** The fields as a flat list, so a Fragment of fields counts as its fields and not as one. */
const fieldsOf = (children: React.ReactNode): React.ReactNode[] =>
  React.Children.toArray(children).flatMap((child) =>
    React.isValidElement<{ children?: React.ReactNode }>(child) &&
    child.type === React.Fragment
      ? fieldsOf(child.props.children)
      : [child],
  );

// At most four columns, fewer when the content area is narrow: the sidebar changes that width, so
// the grid follows its own width and not the window's.
const columns =
  'grid min-w-0 items-start gap-form [grid-template-columns:repeat(auto-fill,minmax(max(13rem,calc((100%_-_3*var(--space-form))_/_4)),1fr))]';

/**
 * The search form of a list: primary fields in a grid, an optional collapsed section for the rest,
 * and one footer line with the search and clear buttons so they never depend on a cell's width.
 * Below the `sm` breakpoint only the first field shows until the section is opened.
 */
export const FilterBar = ({
  label,
  onSubmit,
  filtered = false,
  onClear,
  submittable = true,
  children,
  advanced,
  advancedCount = 0,
  error,
  errorId,
  className,
  ...props
}: FilterBarProps) => {
  const t = useTranslate();
  const regionId = React.useId();
  const [open, setOpen] = React.useState(advancedCount > 0);
  // A value that arrives later, such as one from the URL, opens the section.
  React.useEffect(() => {
    if (advancedCount > 0) setOpen(true);
  }, [advancedCount]);

  const [first, ...rest] = fieldsOf(children);
  const hasToggle = Boolean(advanced) || rest.length > 0;

  return (
    <form
      {...props}
      role="search"
      aria-label={label}
      className={cn('grid min-w-0 gap-form', className)}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <div className={columns}>
        {first}
        <div id={regionId} className={cn('contents', !open && 'max-sm:hidden')}>
          {rest}
          {open && advanced}
        </div>
      </div>
      <p
        id={errorId}
        role={error ? 'alert' : undefined}
        className="text-body font-medium text-destructive-text empty:hidden"
      >
        {error}
      </p>
      <div className="flex min-w-0 flex-wrap items-center gap-toolbar">
        {hasToggle && (
          <Button
            type="button"
            variant="tertiary"
            className={cn('min-h-11', !advanced && 'sm:hidden')}
            aria-expanded={open}
            aria-controls={regionId}
            onClick={() => setOpen((current) => !current)}
          >
            <span className="sm:hidden">{t('common:filters')}</span>
            {advanced && (
              <span className="max-sm:hidden">
                {t('common:advancedFilters')}
              </span>
            )}
            {advancedCount > 0 && (
              <span
                className="rounded-supporting bg-secondary px-2 py-0.5 text-xs"
                aria-label={t('common:valueAdvancedFiltersSelected', {
                  count: advancedCount,
                })}
              >
                {advancedCount}
              </span>
            )}
            <ChevronDown
              aria-hidden="true"
              className={cn(
                'size-4 shrink-0 motion-safe:transition-transform',
                open && 'rotate-180',
              )}
            />
          </Button>
        )}
        <div className="ml-auto flex flex-wrap gap-toolbar">
          {filtered && (
            <Button
              action="clearFilters"
              type="button"
              className="min-h-11"
              onClick={onClear}
            />
          )}
          {submittable && (
            <Button action="search" type="submit" className="min-h-11" />
          )}
        </div>
      </div>
    </form>
  );
};
