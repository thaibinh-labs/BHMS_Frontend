import { HomeIcon } from 'lucide-react';
import * as React from 'react';
import { Link } from 'react-router';

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';

export type Breadcrumb4Item = { label: string; href?: string };

export const Breadcrumb4 = ({
  items,
}: {
  items: readonly Breadcrumb4Item[];
}) => {
  if (items.length === 0) return null;

  return (
    <Breadcrumb>
      <BreadcrumbList>
        {items.map((item, index) => (
          <React.Fragment key={`${item.label}-${index}`}>
            {index > 0 && <BreadcrumbSeparator />}
            <BreadcrumbItem>
              {item.href && index !== items.length - 1 ? (
                <BreadcrumbLink asChild>
                  <Link
                    to={item.href}
                    className="group"
                    title={item.href === '/app' ? 'Trang chủ' : undefined}
                  >
                    {index === 0 && item.href === '/app' && (
                      <span className="relative mr-1 after:absolute after:inset-x-0 after:-bottom-1 after:border-b after:border-current after:opacity-0 after:transition-opacity group-hover:after:opacity-100 motion-reduce:after:transition-none">
                        <HomeIcon aria-hidden="true" className="size-3.5" />
                      </span>
                    )}
                    {index === 0 && item.href === '/app' ? (
                      <span className="sr-only">Trang chủ</span>
                    ) : (
                      item.label
                    )}
                  </Link>
                </BreadcrumbLink>
              ) : (
                <BreadcrumbPage>{item.label}</BreadcrumbPage>
              )}
            </BreadcrumbItem>
          </React.Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
};
