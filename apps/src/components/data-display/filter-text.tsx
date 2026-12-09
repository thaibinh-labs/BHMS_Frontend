import { Input } from '@/components/ui/input';

import { FilterField } from './filter-field';

/** A free-text list filter, with the label style and height every filter shares. */
export const FilterText = ({
  label,
  value,
  maxLength,
  onChange,
}: {
  label: string;
  value: string;
  maxLength: number;
  onChange: (value: string) => void;
}) => (
  <FilterField label={label}>
    <Input
      maxLength={maxLength}
      autoComplete="off"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  </FilterField>
);
