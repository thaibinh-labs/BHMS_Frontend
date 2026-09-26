import * as React from 'react';

import { Head } from '@/components/seo';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { env } from '@/config/env';

type LayoutProps = {
  children: React.ReactNode;
  title: string;
};

export const AuthLayout = ({ children, title }: LayoutProps) => (
  <>
    <Head title={title} />
    <div className="flex min-h-screen flex-col justify-center bg-muted py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <p className="text-center text-label tracking-wide text-muted-foreground">
          BHMS
        </p>
        <h1 className="mt-3 text-center text-page-title text-foreground">
          {title}
        </h1>
        {env.ENABLE_API_MOCKING && (
          <Alert className="mt-4 text-left" variant="warning">
            <AlertDescription>
              Dữ liệu mô phỏng - chỉ dùng để xem giao diện.
            </AlertDescription>
          </Alert>
        )}
      </div>
      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-card px-4 py-8 text-card-foreground shadow-operational sm:rounded-lg sm:px-10">
          {children}
        </div>
      </div>
    </div>
  </>
);
