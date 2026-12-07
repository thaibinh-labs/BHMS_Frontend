import {
  SELECT_EMPTY_VALUE,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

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
  <label className="grid min-w-0 gap-2 text-body font-medium">
    {label}
    <Select
      value={value || SELECT_EMPTY_VALUE}
      onValueChange={(next) =>
        onChange(next === SELECT_EMPTY_VALUE ? '' : next)
      }
    >
      <SelectTrigger className="min-h-11">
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
  </label>
);
