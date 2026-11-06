import { MoreHorizontal } from 'lucide-react';
import { Fragment, useId, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';

import { Button, buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown';
import { Spinner } from '@/components/ui/spinner';
import { useTranslate } from '@/lib/i18n/instance';
import { cn } from '@/utils/cn';

import { resolveActionLayout } from './action-layout';
import { ActionReason } from './action-reason';
import type { PageAction } from './page-types';

const toneClass = (action: PageAction) =>
  action.tone === 'success'
    ? 'border-success bg-success text-success-foreground hover:bg-success/90 hover:text-success-foreground'
    : undefined;

const variant = (action: PageAction) =>
  action.tone === 'destructive'
    ? 'destructive'
    : action.priority === 'primary'
      ? 'default'
      : 'outline';

export const PageActionBar = ({
  actions,
  label: providedLabel,
}: {
  actions: readonly PageAction[];
  label?: string;
}) => {
  const t = useTranslate();

  const label = providedLabel ?? t('common:pageActions');

  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const measurements = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const focused = useRef<string>();
  const relocatedFocus = useRef<HTMLElement | null>(null);
  const [open, setOpen] = useState(false);
  const [geometry, setGeometry] = useState({
    width: 0,
    widths: [] as number[],
    menu: 44,
    gap: 0,
  });

  const visible = actions.filter((action) => action.visible !== false);
  const { direct, overflow } = resolveActionLayout(
    visible,
    geometry.width,
    geometry.widths,
    geometry.menu,
    geometry.gap,
  );
  const directKey = direct.map((action) => action.id).join('|');

  const previousDirect = useRef(directKey);

  useLayoutEffect(() => {
    const element = root.current;
    const samples = measurements.current;
    if (!element || !samples) return;

    const measure = () => {
      const active =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      focused.current =
        active?.dataset.actionBar === id ? active.dataset.actionId : undefined;
      const nodes = Array.from(samples.children);
      const next = {
        width: element.getBoundingClientRect().width,
        widths: nodes
          .slice(0, -1)
          .map((node) => node.getBoundingClientRect().width),
        menu: nodes.at(-1)?.getBoundingClientRect().width ?? 44,
        gap: Number.parseFloat(getComputedStyle(element).columnGap) || 0,
      };
      setGeometry((old) =>
        JSON.stringify(old) === JSON.stringify(next) ? old : next,
      );
    };

    measure();
    const observer =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(measure);
    observer?.observe(element);
    for (const sample of Array.from(samples.children))
      observer?.observe(sample);
    window.addEventListener('resize', measure);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [actions, id]);

  useLayoutEffect(() => {
    if (previousDirect.current !== directKey && focused.current) {
      const target = Array.from(
        root.current?.querySelectorAll<HTMLElement>('[data-action-id]') ?? [],
      ).find((node) => node.dataset.actionId === focused.current);
      setOpen(false);
      relocatedFocus.current = target ?? trigger.current;
      (target ?? trigger.current)?.focus();
    }

    previousDirect.current = directKey;
  }, [directKey]);

  if (!visible.length) return null;

  return (
    <div
      ref={root}
      role="group"
      aria-label={label}
      className="relative flex w-full min-w-0 flex-wrap items-start justify-end gap-toolbar"
    >
      <div
        ref={measurements}
        aria-hidden="true"
        className="pointer-events-none invisible fixed left-0 top-0 flex size-0 gap-toolbar overflow-hidden [&>*]:shrink-0"
      >
        {visible.map((action) => (
          <span
            key={action.id}
            className={cn(
              buttonVariants({ variant: variant(action), size: 'lg' }),
              toneClass(action),
            )}
          >
            {(action.icon || action.pending) && <span className="size-4" />}
            {action.shortLabel ?? action.label}
          </span>
        ))}
        <span
          className={cn(buttonVariants({ variant: 'outline', size: 'icon' }))}
        />
      </div>
      {direct.map((action) => {
        const reason = action.disabledReason;
        const blocked = Boolean(reason || action.pending);
        const descriptionId = `${id}-${action.id}-reason`;
        const content = (
          <>
            {action.icon && !action.pending && (
              <span
                aria-hidden="true"
                className="size-4 shrink-0 [&>svg]:size-full"
              >
                {action.icon}
              </span>
            )}
            <span className="min-w-0 whitespace-normal break-words">
              {action.shortLabel ?? action.label}
            </span>
          </>
        );

        return (
          <div key={action.id} className="min-w-0 max-w-full">
            {action.kind === 'link' ? (
              blocked ? (
                <span
                  role="link"
                  aria-label={action.label}
                  aria-disabled="true"
                  aria-busy={action.pending || undefined}
                  tabIndex={0}
                  aria-describedby={reason ? descriptionId : undefined}
                  data-action-bar={id}
                  data-action-id={action.id}
                  className={cn(
                    buttonVariants({ variant: variant(action), size: 'lg' }),
                    toneClass(action),
                    'h-auto min-h-touch max-w-full whitespace-normal opacity-50',
                  )}
                >
                  {action.pending && (
                    <span aria-hidden="true" className="inline-flex shrink-0">
                      <Spinner size="sm" className="text-current" />
                    </span>
                  )}
                  {content}
                </span>
              ) : (
                <Button
                  asChild
                  size="lg"
                  variant={variant(action)}
                  className={cn(
                    'h-auto min-h-touch max-w-full whitespace-normal',
                    toneClass(action),
                  )}
                >
                  <Link
                    to={action.to}
                    aria-label={action.label}
                    data-action-bar={id}
                    data-action-id={action.id}
                  >
                    {content}
                  </Link>
                </Button>
              )
            ) : (
              <Button
                type="button"
                size="lg"
                variant={variant(action)}
                className={cn(
                  'h-auto min-h-touch max-w-full whitespace-normal',
                  toneClass(action),
                )}
                disabled={blocked}
                isLoading={action.pending}
                aria-label={action.label}
                aria-describedby={reason ? descriptionId : undefined}
                aria-busy={action.pending || undefined}
                data-action-bar={id}
                data-action-id={action.id}
                onClick={() => {
                  if (!blocked) action.onSelect();
                }}
              >
                {content}
              </Button>
            )}
            {reason && (
              <ActionReason id={descriptionId} className="max-w-xs">
                {reason}
              </ActionReason>
            )}
          </div>
        );
      })}
      {overflow.length > 0 && (
        <DropdownMenu modal={false} open={open} onOpenChange={setOpen}>
          <DropdownMenuTrigger asChild>
            <Button
              ref={trigger}
              type="button"
              variant="outline"
              size="icon"
              aria-label={t('common:addValue', {
                v0: label.toLocaleLowerCase('vi'),
              })}
            >
              <MoreHorizontal aria-hidden="true" className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            onCloseAutoFocus={(event) => {
              if (relocatedFocus.current) {
                event.preventDefault();
                relocatedFocus.current.focus();
                relocatedFocus.current = null;
              }
            }}
          >
            {overflow.map((action, index) => {
              const reason = action.disabledReason;
              const blocked = Boolean(reason || action.pending);
              const content = (
                <>
                  {(action.icon || action.pending) && (
                    <span
                      aria-hidden="true"
                      className="size-4 shrink-0 [&>svg]:size-full"
                    >
                      {action.pending ? (
                        <Spinner size="sm" className="text-current" />
                      ) : (
                        action.icon
                      )}
                    </span>
                  )}
                  <span className="min-w-0 break-words">
                    {action.label}
                    {reason && (
                      <span className="block text-metadata text-muted-foreground">
                        {reason}
                      </span>
                    )}
                  </span>
                </>
              );
              const props = {
                'data-action-bar': id,
                'data-action-id': action.id,
                'aria-disabled': blocked ? true : undefined,
                'aria-busy': action.pending || undefined,
                className:
                  action.tone === 'destructive'
                    ? 'text-destructive-text'
                    : action.tone === 'success'
                      ? 'text-success focus:text-success'
                      : undefined,
              };

              return (
                <Fragment key={action.id}>
                  {index > 0 &&
                    (overflow[index - 1].tone === 'destructive') !==
                      (action.tone === 'destructive') && (
                      <DropdownMenuSeparator />
                    )}
                  {action.kind === 'link' && !blocked ? (
                    <DropdownMenuItem {...props} asChild>
                      <Link to={action.to}>{content}</Link>
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem
                      {...props}
                      onSelect={(event) => {
                        if (blocked) event.preventDefault();
                        else if (action.kind === 'command') action.onSelect();
                      }}
                    >
                      {content}
                    </DropdownMenuItem>
                  )}
                </Fragment>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
};
