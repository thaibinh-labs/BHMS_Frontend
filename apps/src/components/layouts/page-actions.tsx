import { ArrowLeft, Plus } from 'lucide-react';

import type { PageAction } from './page-types';

export const backToListAction = (to: string): PageAction => ({
  id: 'back',
  kind: 'link',
  label: 'Quay lại danh sách',
  shortLabel: 'Quay lại',
  icon: <ArrowLeft aria-hidden="true" />,
  to,
});

export const createPageAction = ({
  id,
  label,
  to,
}: {
  id: string;
  label: string;
  to: string;
}): PageAction => ({
  id,
  kind: 'link',
  label,
  shortLabel: 'Tạo',
  icon: <Plus aria-hidden="true" />,
  priority: 'primary',
  to,
});
