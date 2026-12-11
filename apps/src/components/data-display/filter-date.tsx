import { DatePicker } from '@/components/ui/date-time-picker';
import { businessTimeZone } from '@/lib/business-date';

/** One day in a list filter, picked in the business calendar; an empty value means any day. */
export const FilterDate = ({
  label,
  name,
  value,
  onChange,
  hideLabel,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  /** The label stays for screen readers; use it when the field sits in a row of other controls. */
  hideLabel?: boolean;
}) => (
  <div className="min-w-0">
    <DatePicker
      label={label}
      name={name}
      value={value}
      hideLabel={hideLabel}
      timeZone={businessTimeZone}
      onValueChange={onChange}
    />
  </div>
);
