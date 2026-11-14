import * as React from 'react';

import { BHMSLogo } from '@/components/brand/bhms-logo';
import { LanguageSelector } from '@/components/language-selector';
import { Head } from '@/components/seo';
import { useTranslate } from '@/lib/i18n/instance';

type LayoutProps = {
  children: React.ReactNode;
  title: string;
};

export const AuthLayout = ({ children, title }: LayoutProps) => {
  const t = useTranslate();

  return (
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
              {t('common:clearPropertyOperationsManagement')}
            </h2>
            <p className="mt-4 max-w-md text-body text-brand-muted">
              {t(
                'common:accessOperationalToolsAccordingToYourBHMSAccountPermissions',
              )}
            </p>
          </div>
          <p className="relative text-label text-brand-muted">
            {t('common:bHMSPropertyManagement')}
          </p>
        </aside>

        <main
          aria-labelledby="login-heading"
          className="relative flex w-full flex-col justify-center bg-background px-4 py-16 sm:px-8 lg:px-12"
        >
          <LanguageSelector className="absolute right-4 top-4 sm:right-6 sm:top-6" />
          <div className="mx-auto mb-8 flex w-full max-w-md items-center lg:hidden">
            <BHMSLogo markClassName="size-8" />
          </div>
          <section className="mx-auto w-full max-w-md">
            <div className="mb-6">
              <h1
                id="login-heading"
                className="text-page-title text-foreground"
              >
                {title}
              </h1>
              <p className="mt-2 text-body text-muted-foreground">
                {t('common:signInToContinue')}
              </p>
            </div>
            <div className="text-card-foreground">{children}</div>
          </section>
        </main>
      </div>
    </>
  );
};
