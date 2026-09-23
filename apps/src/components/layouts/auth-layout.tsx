import * as React from 'react';

import { Head } from '@/components/seo';

type LayoutProps = {
  children: React.ReactNode;
  title: string;
};

export const AuthLayout = ({ children, title }: LayoutProps) => (
  <>
    <Head title={title} />
    <div className="flex min-h-screen flex-col justify-center bg-gray-50 py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <p className="text-center text-sm font-semibold tracking-wide text-gray-700">
          BHMS
        </p>
        <h1 className="mt-3 text-center text-3xl font-extrabold text-gray-900">
          {title}
        </h1>
      </div>
      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white px-4 py-8 shadow sm:rounded-lg sm:px-10">
          {children}
        </div>
      </div>
    </div>
  </>
);
