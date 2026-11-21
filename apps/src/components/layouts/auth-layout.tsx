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
      <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-brand-gradient px-4 pb-48 pt-16 text-brand-foreground md:py-16">
        <img
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full select-none object-contain object-bottom md:object-cover"
          draggable={false}
          src="/brand/login-scene.svg"
        />
        <LanguageSelector className="absolute right-4 top-4 text-brand-foreground hover:bg-brand-foreground/10 hover:text-brand-foreground sm:right-6 sm:top-6" />
        <main
          aria-labelledby="login-heading"
          className="relative w-full max-w-md"
        >
          <section className="relative rounded-overlay bg-card px-5 pb-6 pt-12 text-card-foreground shadow-raised sm:px-8 sm:pb-8">
            <div className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2">
              <BHMSLogo
                showName={false}
                markClassName="size-16 shadow-raised"
              />
            </div>
            <div className="mb-6 text-center">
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
            <div>{children}</div>
          </section>
        </main>
        <p className="relative mt-6 hidden text-label text-brand-muted md:block">
          {t('common:bHMSPropertyManagement')}
        </p>
      </div>
    </>
  );
};
