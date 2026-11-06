import {
  propertyCreateSchema,
  floorCreateSchema,
} from '@/features/properties/api/hierarchy-contracts';
import { roomCreateSchema } from '@/features/properties/api/room-contracts';
import { createAppI18n, translatorFor } from '@/lib/i18n/instance';
import { validationErrorMap } from '@/lib/i18n/validation';

const validRoom = {
  code: 'R1',
  typeLabel: 'Studio',
  currentRentalAmount: '9223372036854775807',
  area: '20.00',
  capacity: 2,
  status: 'available',
};

test.each(['vi', 'en'] as const)(
  'structured issues resolve in %s without changing paths or transformations',
  (language) => {
    const t = translatorFor(createAppI18n(language));
    const result = propertyCreateSchema.safeParse(
      { code: '', name: '', address: null, description: null },
      { errorMap: validationErrorMap(t) },
    );
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error.issues.map((issue) => issue.path)).toEqual([
      ['code'],
      ['name'],
    ]);
    expect(result.error.issues[0].message).toBe(
      language === 'vi'
        ? 'Thông tin này là bắt buộc.'
        : 'This information is required.',
    );
    const room = roomCreateSchema.parse(validRoom, {
      errorMap: validationErrorMap(t),
    });
    expect(room.currentRentalAmount).toBe('9223372036854775807');
    expect(room.buildingId).toBeNull();
    expect(room.floorId).toBeNull();
    const invalidRoom = roomCreateSchema.safeParse(
      { ...validRoom, code: '' },
      { errorMap: validationErrorMap(t) },
    );
    expect(invalidRoom.success).toBe(false);
    if (!invalidRoom.success)
      expect(invalidRoom.error.issues[0].message).toBe(
        language === 'vi'
          ? 'Thông tin này là bắt buộc.'
          : 'This information is required.',
      );
  },
);

test('custom issues preserve paired location semantics and hide submitted values', () => {
  const schema = roomCreateSchema;

  for (const language of ['vi', 'en'] as const) {
    const result = schema.safeParse(
      {
        ...validRoom,
        buildingId: '11111111-1111-4111-8111-111111111111',
        floorId: null,
      },
      { errorMap: validationErrorMap(translatorFor(createAppI18n(language))) },
    );
    expect(result.success).toBe(false);
    if (result.success) continue;
    expect(result.error.issues[0].path).toEqual(['floorId']);
    expect(result.error.issues[0].message).toBe(
      language === 'vi'
        ? 'Chọn đầy đủ tòa nhà và tầng, hoặc để trống cả hai.'
        : 'Select both a building and floor, or neither.',
    );
    expect(result.error.issues[0].message).not.toContain('11111111');
  }
});

test('numeric predicates remain identical under both UI languages', () => {
  for (const displayOrder of [
    'invalid',
    -1,
    2147483648,
    1.5,
    0,
    2147483647,
    null,
  ]) {
    const outcomes = (['vi', 'en'] as const).map((language) =>
      floorCreateSchema.safeParse(
        { code: 'F1', name: 'Floor', displayOrder },
        {
          errorMap: validationErrorMap(translatorFor(createAppI18n(language))),
        },
      ),
    );
    expect(outcomes[0].success).toBe(outcomes[1].success);
    if (!outcomes[0].success && !outcomes[1].success)
      expect(
        outcomes[0].error.issues.map((issue) => [issue.path, issue.code]),
      ).toEqual(
        outcomes[1].error.issues.map((issue) => [issue.path, issue.code]),
      );
  }
});
