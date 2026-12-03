import { Check, ChevronDown, RefreshCw, Search } from 'lucide-react';
import * as React from 'react';

import { useTranslate } from '@/lib/i18n/instance';
import { cn } from '@/utils/cn';

import { Button } from '../button';
import { FieldError } from '../form/field-error';
import { Input } from '../input';
import { Popover, PopoverContent, PopoverTrigger } from '../popover';

export type SearchableOption = {
  value: string;
  label: string;
  keywords?: readonly string[];
  disabled?: boolean;
};
type Selection =
  | {
      mode: 'single';
      value: string | null;
      onValueChange: (value: string | null) => void;
    }
  | {
      mode: 'multiple';
      value: readonly string[];
      onValueChange: (value: string[]) => void;
    };
export type SearchableSelectProps = Selection & {
  id?: string;
  label: string;
  options: readonly SearchableOption[];
  placeholder?: string;
  helperText?: string;
  error?: string;
  reserveErrorSpace?: boolean;
  disabled?: boolean;
  loading?: boolean;
  loadingText?: string;
  emptyText?: string;
  loadError?: string;
  onRetry?: () => void;
  footerAction?: {
    label: string;
    icon: React.ReactNode;
    onSelect: () => void;
  };
  /** Opt-in server search; local consumers keep client-side filtering. */
  remote?: {
    search: string;
    onSearchChange: (value: string) => void;
    onCompositionStart: () => void;
    onCompositionEnd: (value: string) => void;
    onOpenChange: (open: boolean) => void;
    hasMore: boolean;
    loadingMore: boolean;
    loadMoreError?: string;
    onLoadMore: () => void;
  };
};

const searchable = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLocaleLowerCase('vi-VN');

export const SearchableSelect = (props: SearchableSelectProps) => {
  const t = useTranslate();

  const generatedId = React.useId();

  const id = props.id ?? generatedId;

  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [active, setActive] = React.useState(0);
  const input = React.useRef<HTMLInputElement>(null);
  const trigger = React.useRef<HTMLButtonElement>(null);
  const list = React.useRef<HTMLDivElement>(null);

  const values =
    props.mode === 'single'
      ? props.value === null
        ? []
        : [props.value]
      : props.value;
  const selected = props.options.filter((option) =>
    values.includes(option.value),
  );
  const summary =
    props.mode === 'multiple' && values.length > 1
      ? t('common:valueSelectedItems', { count: values.length })
      : selected[0]?.label ??
        (values.length
          ? t('common:selected')
          : props.placeholder ?? t('common:all'));

  const filterOptions = (query: string) =>
    props.options.filter((option) =>
      searchable([option.label, ...(option.keywords ?? [])].join(' ')).includes(
        searchable(query.trim()),
      ),
    );

  const options = props.remote ? props.options : filterOptions(search);
  const available = props.loading || props.loadError ? [] : options;
  const activeIndex =
    props.remote && (active < 0 || active >= available.length)
      ? available.findIndex((option) => !option.disabled)
      : active;
  const activeOption = available[activeIndex];

  const choose = (option: SearchableOption) => {
    if (props.disabled || option.disabled) return;

    if (props.mode === 'single') {
      props.onValueChange(option.value);
      setOpen(false);
      props.remote?.onOpenChange(false);
    } else {
      props.onValueChange(
        values.includes(option.value)
          ? values.filter((value) => value !== option.value)
          : [...values, option.value],
      );
    }
  };

  const move = (direction: number) => {
    const enabled = available
      .map((option, index) => (option.disabled ? -1 : index))
      .filter((index) => index >= 0);
    if (!enabled.length) return;
    const position = enabled.indexOf(activeIndex);

    if (position < 0) {
      setActive(direction > 0 ? enabled[0] : enabled[enabled.length - 1]);

      return;
    }

    setActive(
      enabled[(position + direction + enabled.length) % enabled.length],
    );
  };

  React.useEffect(() => {
    if (open)
      list.current
        ?.querySelector<HTMLElement>(`[data-active="true"]`)
        ?.scrollIntoView({ block: 'nearest' });
  }, [active, open, search]);

  return (
    <div className="grid min-w-0 gap-2">
      <label id={`${id}-label`} htmlFor={id} className="text-body font-medium">
        {props.label}
      </label>
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          props.remote?.onOpenChange(next);

          if (next) {
            setSearch('');
            setActive(props.options.findIndex((option) => !option.disabled));
          }
        }}
      >
        <PopoverTrigger asChild>
          <Button
            ref={trigger}
            id={id}
            type="button"
            variant="secondary"
            role="combobox"
            aria-labelledby={`${id}-label`}
            aria-controls={open ? `${id}-list` : undefined}
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-invalid={Boolean(props.error)}
            aria-describedby={[
              `${id}-value`,
              props.error
                ? `${id}-error`
                : props.helperText
                  ? `${id}-help`
                  : '',
            ]
              .filter(Boolean)
              .join(' ')}
            disabled={props.disabled}
            className="min-h-11 w-full min-w-0 text-left [&>span]:w-full [&>span]:justify-between"
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                setOpen(true);
                props.remote?.onOpenChange(true);
                setSearch('');
                setActive(
                  props.options.findIndex((option) => !option.disabled),
                );
              }
            }}
          >
            <span id={`${id}-value`} className="truncate">
              {summary}
            </span>
            <ChevronDown aria-hidden="true" className="size-4 shrink-0" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="flex max-h-[min(28rem,var(--radix-popover-content-available-height))] w-[var(--radix-popover-trigger-width)] min-w-0 max-w-[calc(100vw-2rem)] flex-col overflow-hidden p-0"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            input.current?.focus();
          }}
        >
          <div className="relative shrink-0 border-b p-2">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-5 top-5 size-4 text-muted-foreground"
            />
            <Input
              ref={input}
              type="search"
              role="combobox"
              aria-label={t('common:searchValue', {
                v0: props.label.toLocaleLowerCase('vi-VN'),
              })}
              aria-expanded={open}
              aria-controls={`${id}-list`}
              aria-autocomplete="list"
              aria-activedescendant={
                activeOption && !activeOption.disabled
                  ? `${id}-option-${activeIndex}`
                  : undefined
              }
              placeholder={t('common:search2')}
              maxLength={props.remote ? 100 : undefined}
              value={props.remote?.search ?? search}
              className="min-h-11 pl-9 text-base sm:text-sm"
              onChange={(event) => {
                setSearch(event.target.value);
                props.remote?.onSearchChange(event.target.value);
                setActive(
                  (props.remote
                    ? props.options
                    : filterOptions(event.target.value)
                  ).findIndex((option) => !option.disabled),
                );
              }}
              onCompositionStart={props.remote?.onCompositionStart}
              onCompositionEnd={(event) =>
                props.remote?.onCompositionEnd(event.currentTarget.value)
              }
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing) return;

                if (event.key === 'Escape') {
                  event.preventDefault();
                  event.stopPropagation();
                  setOpen(false);
                  props.remote?.onOpenChange(false);
                }

                if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                  event.preventDefault();
                  move(event.key === 'ArrowDown' ? 1 : -1);
                }

                if (event.key === 'Home' || event.key === 'End') {
                  event.preventDefault();
                  setActive(
                    event.key === 'Home'
                      ? available.findIndex((option) => !option.disabled)
                      : available
                          .map((option) => !option.disabled)
                          .lastIndexOf(true),
                  );
                }

                if (event.key === 'Enter') {
                  event.preventDefault();
                  if (activeOption) choose(activeOption);
                }
              }}
            />
          </div>
          {props.remote &&
            (props.remote.hasMore || props.remote.loadMoreError) && (
              <div className="space-y-2 border-t p-2">
                {props.remote.loadMoreError && (
                  <p role="alert" className="text-body text-destructive">
                    {props.remote.loadMoreError}
                  </p>
                )}
                <Button
                  type="button"
                  variant="secondary"
                  disabled={props.remote.loadingMore}
                  onClick={props.remote.onLoadMore}
                  className="min-h-11 w-full"
                >
                  {props.remote.loadingMore
                    ? t('common:loadingMore')
                    : props.remote.loadMoreError
                      ? t('common:retryLoadingMore')
                      : t('common:loadMore')}
                </Button>
              </div>
            )}
          <div
            ref={list}
            id={`${id}-list`}
            role="listbox"
            aria-label={props.label}
            aria-multiselectable={props.mode === 'multiple' || undefined}
            aria-busy={props.loading || undefined}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1"
          >
            {available.map((option, index) => (
              <div
                key={option.value}
                id={`${id}-option-${index}`}
                role="option"
                tabIndex={-1}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    choose(option);
                  }
                }}
                aria-selected={values.includes(option.value)}
                aria-disabled={option.disabled || undefined}
                data-active={index === activeIndex}
                className={cn(
                  'flex min-h-11 cursor-pointer items-center gap-2 rounded-control px-3 py-2 text-body [overflow-wrap:anywhere]',
                  index === activeIndex && 'bg-accent text-accent-foreground',
                  option.disabled && 'cursor-not-allowed opacity-50',
                )}
                onMouseDown={(event) => event.preventDefault()}
                onMouseMove={() => {
                  if (!option.disabled) setActive(index);
                }}
                onClick={() => choose(option)}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'flex size-5 shrink-0 items-center justify-center',
                    props.mode === 'multiple' &&
                      'rounded-detail border border-input',
                    values.includes(option.value) &&
                      props.mode === 'multiple' &&
                      'border-primary bg-primary text-primary-foreground',
                  )}
                >
                  {values.includes(option.value) && (
                    <Check className="size-4" />
                  )}
                </span>
                {option.label}
              </div>
            ))}
          </div>
          {(props.loading || props.loadError || !available.length) && (
            <div
              className="space-y-2 p-3 text-body text-muted-foreground"
              role={props.loadError ? 'alert' : 'status'}
            >
              {props.loading
                ? props.loadingText ?? t('common:loadingOptions')
                : props.loadError ??
                  props.emptyText ??
                  t('common:noMatchingOptions')}
              {props.loadError && props.onRetry && (
                <Button
                  type="button"
                  variant="secondary"
                  icon={<RefreshCw aria-hidden="true" className="size-4" />}
                  onClick={props.onRetry}
                  className="min-h-11"
                >
                  {t('common:tryAgain')}
                </Button>
              )}
            </div>
          )}
          {props.footerAction && (
            <div className="shrink-0 border-t p-1">
              <Button
                type="button"
                variant="tertiary"
                className="min-h-11 w-full justify-start"
                icon={props.footerAction.icon}
                onClick={() => {
                  setOpen(false);
                  props.footerAction?.onSelect();
                }}
              >
                {props.footerAction.label}
              </Button>
            </div>
          )}
        </PopoverContent>
      </Popover>
      <span role="status" className="sr-only">
        {values.length
          ? `${props.label}: ${summary}`
          : t('common:valueNotSelected', { v0: props.label })}
      </span>
      {props.helperText && (
        <p id={`${id}-help`} className="text-body text-muted-foreground">
          {props.helperText}
        </p>
      )}
      {(props.reserveErrorSpace !== false || props.error) && (
        <FieldError id={`${id}-error`} message={props.error} />
      )}
    </div>
  );
};
