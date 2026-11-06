import type { PropertyCreate as PropertyCreateInput } from '@/features/properties/api/hierarchy-contracts';

export const empty: PropertyCreateInput = {
  code: '',
  name: '',
  address: null,
  description: null,
};

export const project = (value: PropertyCreateInput) => ({
  code: value.code.trim(),
  name: value.name.trim(),
  address: value.address?.trim() || null,
  description: value.description?.trim() || null,
});
