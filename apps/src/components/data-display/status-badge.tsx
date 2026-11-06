import { Badge } from '@/components/ui/badge';

export type StatusTone =
  | 'default'
  | 'secondary'
  | 'success'
  | 'warning'
  | 'information'
  | 'destructive'
  | 'outline';

export const StatusBadge = ({
  label,
  tone = 'secondary',
}: {
  label: string;
  tone?: StatusTone;
}) => <Badge variant={tone}>{label}</Badge>;
