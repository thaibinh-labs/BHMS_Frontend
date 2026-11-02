import { StatusBadge } from '@/components/data-display';

export const PropertyStatus = ({
  status,
}: {
  status: 'active' | 'inactive';
}) => (
  <StatusBadge
    label={status === 'active' ? 'Hoạt động' : 'Ngưng hoạt động'}
    tone={status === 'active' ? 'success' : 'secondary'}
  />
);
