import { DatePicker } from '@/components/ui/date-time-picker';
import { businessTimeZone } from '@/lib/business-date';

/** One day in a list filter, picked in the business calendar; an empty value means any day. */
export const FilterDate = ({
  label,
  name,
  value,
  onChange,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
}) => (
  <div className="min-w-0">
    <DatePicker
      label={label}
      name={name}
      value={value}
      timeZone={businessTimeZone}
      onValueChange={onChange}
    />
  </div>
);
