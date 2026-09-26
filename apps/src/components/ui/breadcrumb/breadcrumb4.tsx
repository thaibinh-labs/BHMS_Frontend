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
            {index > 0 && <BreadcrumbSeparator>/</BreadcrumbSeparator>}
            <BreadcrumbItem>
              {item.href && index !== items.length - 1 ? (
                <BreadcrumbLink asChild>
                  <Link to={item.href}>
                    {index === 0 && (
                      <HomeIcon aria-hidden="true" className="mr-1 size-3.5" />
                    )}
                    {index === 0 ? (
                      <span className="sr-only">{item.label}</span>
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
