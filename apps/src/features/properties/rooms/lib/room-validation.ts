import {
  roomAreaSchema,
  roomRentSchema,
} from '@/features/properties/api/room-contracts';
import { integerSchema } from '@/lib/api-contracts';
import { normalizeFieldPath } from '@/lib/form-feedback';
import { translate } from '@/lib/i18n/instance';
import type { Translate } from '@/lib/i18n/resources';

/** Normalize only valid numeric drafts; invalid text must remain dirty. */
export const projectRoomNumbers = (value: {
  area: string;
  currentRentalAmount: string;
  capacity: string;
}) => {
  const rent = roomRentSchema.safeParse(value.currentRentalAmount.trim());
  const area = roomAreaSchema.safeParse(value.area.trim() || null);
  const capacity = integerSchema.safeParse(value.capacity.trim());

  return {
    currentRentalAmount: rent.success ? rent.data : value.currentRentalAmount,
    area: area.success
      ? area.data?.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '') ?? null
      : value.area,
    capacity:
      capacity.success && capacity.data >= 1 && capacity.data <= 2147483647
        ? capacity.data
        : value.capacity,
  };
};

export const roomFieldName = (field: string) => {
  const key = normalizeFieldPath(field).split('.').pop()?.toLowerCase() ?? '';

  return (
    (
      {
        typelabel: 'typeLabel',
        currentrentalamount: 'currentRentalAmount',
        buildingid: 'buildingId',
        floorid: 'floorId',
        independentonly: 'independentOnly',
      } as Record<string, string>
    )[key] ?? key
  );
};

export const roomFieldErrors = (
  errors: Record<string, string[]>,
  code?: string,
  t: Translate = translate,
) => {
  const result = Object.fromEntries(
    Object.entries(errors).map(([field, messages]) => {
      const name = roomFieldName(field);

      return [name, messages.join(' ')];
    }),
  );
  if (code === 'duplicate_resource')
    result.code = t('properties:roomCodeIsAlreadyUsedAtThisProperty');

  return result;
};
