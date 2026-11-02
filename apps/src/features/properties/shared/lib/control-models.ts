import type { SearchableSelectProps } from '@/components/ui/searchable-select/searchable-select';
import type { HierarchyListInput } from '@/lib/api-contracts';

/** Selector consumers need option state, not the query observer implementation. */
export type LocationOption = {
  id: string;
  code: string;
  name: string;
  status: 'active' | 'inactive';
};
export type LocationSelectorModel = {
  data: LocationOption[];
  isPending: boolean;
  isError: boolean;
  remote: NonNullable<SearchableSelectProps['remote']>;
  refetch: () => Promise<unknown>;
};
export type HierarchyFilterModel = {
  input: HierarchyListInput & { page: number; pageSize: number };
  valid: boolean;
  active: boolean;
  searchDraft: string;
  changeSearch: (value: string) => void;
  compositionStart: () => void;
  compositionEnd: (value: string) => void;
  update: (key: 'q' | 'status' | 'page' | 'pageSize', value: string) => void;
  reset: () => void;
};
