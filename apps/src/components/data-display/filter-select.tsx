import {
  SELECT_EMPTY_VALUE,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import { FilterField } from './filter-field';

/** One choice in a list filter; an empty value means any, labelled by `anyLabel`. */
export const FilterSelect = ({
  label,
  value,
  anyLabel,
  options,
  onChange,
}: {
  label: string;
  value: string;
  anyLabel: string;
  options: readonly { value: string; label: string }[];
  onChange: (value: string) => void;
}) => (
  <FilterField label={label}>
    <Select
      value={value || SELECT_EMPTY_VALUE}
      onValueChange={(next) =>
        onChange(next === SELECT_EMPTY_VALUE ? '' : next)
      }
    >
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={SELECT_EMPTY_VALUE}>{anyLabel}</SelectItem>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  </FilterField>
);
