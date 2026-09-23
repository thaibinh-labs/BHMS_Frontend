import * as React from 'react';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export type SectionCardProps = React.ComponentProps<typeof Card> & {
  title?: string;
  description?: string;
};

export const SectionCard = ({
  title,
  description,
  children,
  ...props
}: SectionCardProps) => (
  <Card {...props}>
    {(title || description) && (
      <CardHeader className="border-b px-5 py-4">
        {title && <CardTitle className="text-base">{title}</CardTitle>}
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
    )}
    <CardContent className="p-5">{children}</CardContent>
  </Card>
);
