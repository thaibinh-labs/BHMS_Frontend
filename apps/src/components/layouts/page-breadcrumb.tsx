import { ChevronRight, Home } from 'lucide-react';
import { Fragment } from 'react';
import { Link } from 'react-router';

import type { PageBreadcrumbItem } from './page-types';

export const PageBreadcrumb = ({
  items,
}: {
  items: readonly PageBreadcrumbItem[];
}) => {
  if (!items.length) return null;
  return (
    <nav aria-label="Đường dẫn trang" className="min-w-0">
      <ol className="flex min-w-0 flex-wrap items-center gap-1 text-sm">
        {items.map((item, index) => (
          <Fragment key={index}>
            {index > 0 && (
              <li aria-hidden="true">
                <ChevronRight className="size-3 shrink-0" />
              </li>
            )}
            <li className="min-w-0 max-w-full break-words">
              {index === 0 && item.href === '/app' ? (
                <Link
                  to="/app"
                  className="group inline-flex min-h-touch min-w-7 items-center justify-center rounded-supporting text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label="Trang chủ"
                  title="Trang chủ"
                  aria-current={index === items.length - 1 ? 'page' : undefined}
                >
                  <span className="relative after:absolute after:inset-x-0 after:-bottom-1 after:border-b after:border-current after:opacity-0 after:transition-opacity group-hover:after:opacity-100 motion-reduce:after:transition-none">
                    <Home aria-hidden="true" className="size-3.5" />
                  </span>
                </Link>
              ) : index === items.length - 1 ? (
                <span
                  aria-current="page"
                  className="block break-words py-2 text-foreground"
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
        ))}
      </ol>
    </nav>
  );
};
