import { ChevronRight, Home, MoreHorizontal } from 'lucide-react';
import { Fragment, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown';
import { useTranslate } from '@/lib/i18n/instance';

import type { PageBreadcrumbItem } from './page-types';

export const PageBreadcrumb = ({
  items,
  collapse = 'none',
}: {
  items: readonly PageBreadcrumbItem[];
  collapse?: 'none' | 'leading';
}) => {
  const t = useTranslate();

  const root = useRef<HTMLElement>(null);
  const samples = useRef<HTMLDivElement>(null);
  const [hiddenCount, setHiddenCount] = useState(0);

  useLayoutEffect(() => {
    const element = root.current;
    const measurements = samples.current;

    if (collapse !== 'leading' || !element || !measurements) {
      setHiddenCount(0);

      return;
    }

    const measure = () => {
      const width = element.getBoundingClientRect().width;
      if (!width) return;
      const widths = Array.from(measurements.children).map(
        (child) => child.getBoundingClientRect().width,
      );
      // Each separator is 12px, with a 4px gap on either side.
      let total =
        widths.reduce((sum, value) => sum + value, 0) +
        Math.max(0, widths.length - 1) * 20;
      let count = 0;

      if (total > width && widths.length > 1) {
        total += 44 + 20;

        while (total > width && count < widths.length - 1) {
          total -= widths[count] + 20;
          count++;
        }
      }

      setHiddenCount(count);
    };

    measure();
    const observer =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(measure);
    observer?.observe(element);
    for (const child of Array.from(measurements.children))
      observer?.observe(child);
    window.addEventListener('resize', measure);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [items, collapse]);

  const hidden =
    collapse === 'leading'
      ? Math.min(hiddenCount, Math.max(0, items.length - 1))
      : 0;
  if (!items.length) return null;

  return (
    <nav
      ref={root}
      aria-label={t('common:breadcrumb')}
      className="relative min-w-0"
    >
      {collapse === 'leading' && (
        <div
          ref={samples}
          aria-hidden="true"
          className="pointer-events-none invisible fixed left-0 top-0 flex size-0 overflow-hidden text-sm [&>*]:shrink-0"
        >
          {items.map((item, index) => (
            <span
              key={index}
              className={
                index === 0 && item.href === '/app'
                  ? 'inline-flex min-w-7 justify-center'
                  : index < items.length - 1 && item.href
                    ? 'whitespace-nowrap px-1'
                    : 'whitespace-nowrap'
              }
            >
              {index === 0 && item.href === '/app' ? (
                <Home className="size-3.5" />
              ) : (
                item.label
              )}
            </span>
          ))}
        </div>
      )}
      <ol
        className={
          collapse === 'leading'
            ? 'flex min-w-0 items-center gap-1 text-sm'
            : 'flex min-w-0 flex-wrap items-center gap-1 text-sm'
        }
      >
        {hidden > 0 && (
          <li className="shrink-0">
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="tertiary"
                  size="icon"
                  aria-label={t('common:showEarlierLevels')}
                >
                  <MoreHorizontal aria-hidden="true" className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {items.slice(0, hidden).map((item, index) => (
                  <DropdownMenuItem
                    key={index}
                    disabled={!item.href}
                    asChild={Boolean(item.href)}
                  >
                    {item.href ? (
                      <Link to={item.href}>
                        {item.href === '/app' ? t('common:home') : item.label}
                      </Link>
                    ) : (
                      <span>{item.label}</span>
                    )}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </li>
        )}
        {items.slice(hidden).map((item, visibleIndex) => {
          const index = visibleIndex + hidden;

          return (
            <Fragment key={index}>
              {index > 0 && (
                <li aria-hidden="true" className="shrink-0">
                  <ChevronRight className="size-3 shrink-0" />
                </li>
              )}
              <li
                className={
                  collapse === 'leading'
                    ? index === items.length - 1
                      ? 'min-w-0 flex-1 break-words'
                      : 'min-w-0 shrink-0 break-words'
                    : 'min-w-0 max-w-full break-words'
                }
              >
                {index === 0 && item.href === '/app' ? (
                  <Link
                    to="/app"
                    className="group inline-flex min-h-touch min-w-7 items-center justify-center rounded-supporting text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label={t('common:home')}
                    title={t('common:home')}
                    aria-current={
                      index === items.length - 1 ? 'page' : undefined
                    }
                  >
                    <span className="relative after:absolute after:inset-x-0 after:-bottom-1 after:border-b after:border-current after:opacity-0 after:transition-opacity group-hover:after:opacity-100 motion-reduce:after:transition-none">
                      <Home aria-hidden="true" className="size-3.5" />
                    </span>
                  </Link>
                ) : index === items.length - 1 ? (
                  <span
                    aria-current="page"
                    className="block break-words py-2 text-foreground [overflow-wrap:anywhere]"
                  >
                    {item.label}
                  </span>
                ) : item.href ? (
                  <Link
                    to={item.href}
                    className="inline-flex min-h-touch max-w-full items-center break-words rounded-supporting px-1 text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <span className="block break-words py-2 text-muted-foreground">
                    {item.label}
                  </span>
                )}
              </li>
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
};
