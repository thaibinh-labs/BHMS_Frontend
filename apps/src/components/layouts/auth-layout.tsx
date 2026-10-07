import * as React from 'react';

import { BHMSLogo } from '@/components/brand/bhms-logo';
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
    <div className="grid min-h-screen bg-brand-gradient lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden border-r border-brand-border/20 bg-brand-gradient text-brand-foreground lg:flex lg:flex-col lg:justify-between lg:p-10 xl:p-12">
        <div className="relative w-fit">
          <BHMSLogo
            markClassName="size-10"
            nameClassName="text-brand-foreground [&>span]:text-brand-foreground"
          />
        </div>
        <div className="relative max-w-lg">
          <h2 className="text-3xl font-semibold leading-snug">
            Quản lý vận hành khu trọ rõ ràng.
          </h2>
          <p className="mt-4 max-w-md text-body text-brand-muted">
            Truy cập các công cụ vận hành theo quyền của tài khoản BHMS.
          </p>
        </div>
        <p className="relative text-label text-brand-muted">
          BHMS · Quản lý khu trọ
        </p>
      </aside>

      <main className="flex w-full flex-col justify-center bg-background px-4 py-10 sm:px-8 lg:px-12">
        <div className="mx-auto mb-8 flex w-full max-w-md items-center lg:hidden">
          <BHMSLogo markClassName="size-8" />
        </div>
        <section className="mx-auto w-full max-w-md">
          <div className="mb-6">
            <h1 className="text-page-title text-foreground">{title}</h1>
            <p className="mt-2 text-body text-muted-foreground">
              Đăng nhập để tiếp tục vào hệ thống.
            </p>
          </div>
          {env.ENABLE_API_MOCKING && (
            <Alert className="mb-6" variant="warning">
              <AlertDescription>
                Dữ liệu mô phỏng - chỉ dùng để xem giao diện.
              </AlertDescription>
            </Alert>
          )}
          <div className="text-card-foreground">{children}</div>
        </section>
      </main>
    </div>
  </>
);
