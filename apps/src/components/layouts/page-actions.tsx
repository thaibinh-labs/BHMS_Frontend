import { ArrowLeft, Plus } from 'lucide-react';

import { translate } from '@/lib/i18n/instance';
import type { Translate } from '@/lib/i18n/resources';

import type { PageAction } from './page-types';

export const backToListAction = (
  to: string,
  t: Translate = translate,
): PageAction => ({
  id: 'back',
  kind: 'link',
  label: t('common:backToList'),
  shortLabel: t('common:back'),
  icon: <ArrowLeft aria-hidden="true" />,
  to,
});

export const createPageAction = (
  {
    id,
    label,
    to,
  }: {
    id: string;
    label: string;
    to: string;
  },
  t: Translate = translate,
): PageAction => ({
  id,
  kind: 'link',
  label,
  shortLabel: t('common:create'),
  icon: <Plus aria-hidden="true" />,
  priority: 'primary',
  to,
});
