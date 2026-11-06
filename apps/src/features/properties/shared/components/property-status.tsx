import { StatusBadge } from '@/components/data-display';
import { useTranslate } from '@/lib/i18n/instance';

export const PropertyStatus = ({
  status,
}: {
  status: 'active' | 'inactive';
}) => {
  const t = useTranslate();

  return (
    <StatusBadge
      label={status === 'active' ? t('common:active') : t('common:inactive')}
      tone={status === 'active' ? 'success' : 'secondary'}
    />
  );
};
