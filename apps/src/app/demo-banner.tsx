import { X } from 'lucide-react';
import * as React from 'react';

import { Button } from '@/components/ui/button';
import { useTranslate } from '@/lib/i18n/instance';

/** Shown only in the public demo build, which runs on mock data in the browser. */
export const DemoBanner = () => {
  const t = useTranslate();
  const [isOpen, setIsOpen] = React.useState(true);

  if (!isOpen) return null;

  return (
    <div
      role="status"
      className="fixed inset-x-2 bottom-2 z-notification mx-auto flex max-w-xl items-start gap-3 rounded-md border bg-information-surface p-3 text-sm shadow-md"
    >
      <p className="flex-1">
        <span className="font-semibold text-information">
          {t('app:demoMode')}
        </span>{' '}
        {t('app:demoBannerMessage', {
          email: 'owner@local',
          password: 'demo',
        })}
      </p>
      <Button
        type="button"
        variant="tertiary"
        size="icon"
        aria-label={t('app:dismissDemoBanner')}
        onClick={() => setIsOpen(false)}
      >
        <X aria-hidden="true" />
      </Button>
    </div>
  );
};
