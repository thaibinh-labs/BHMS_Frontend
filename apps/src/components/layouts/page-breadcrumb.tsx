import { ChevronRight, MoreHorizontal } from 'lucide-react';
import { Fragment } from 'react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown';

import type { PageBreadcrumbItem } from './page-types';

export const PageBreadcrumb = ({
  items,
}: {
  items: readonly PageBreadcrumbItem[];
}) => {
  if (!items.length) return null;
  const collapsed = items.length > 3 ? items.slice(1, -2) : [];
  const indexes = collapsed.length
    ? [0, -1, items.length - 2, items.length - 1]
    : items.map((_, index) => index);
  return (
    <nav aria-label="Đường dẫn trang" className="min-w-0">
      <ol className="flex min-w-0 flex-wrap items-center gap-1 text-sm">
        {indexes.map((index, position) => (
          <Fragment key={index}>
            {position > 0 && (
              <li aria-hidden="true">
                <ChevronRight className="size-3 shrink-0" />
              </li>
            )}
            <li className="min-w-0 max-w-full break-words">
              {index === -1 ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label="Xem các trang trước"
                    >
                      <MoreHorizontal aria-hidden="true" className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    {collapsed.map((item, itemIndex) =>
                      item.href ? (
                        <DropdownMenuItem key={itemIndex} asChild>
                          <Link to={item.href} className="break-words">
                            {item.label}
                          </Link>
                        </DropdownMenuItem>
                      ) : (
                        <DropdownMenuItem key={itemIndex}>
                          {item.label}
                        </DropdownMenuItem>
                      ),
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : index === items.length - 1 ? (
                <span
                  aria-current="page"
                  className="block break-words py-2 text-foreground"
                >
                  {items[index].label}
                </span>
              ) : items[index].href ? (
                <Link
                  to={items[index].href!}
                  className="inline-flex min-h-touch max-w-full items-center break-words rounded-supporting px-1 text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {items[index].label}
                </Link>
              ) : (
                <span className="block break-words py-2 text-muted-foreground">
                  {items[index].label}
                </span>
              )}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  );
};
