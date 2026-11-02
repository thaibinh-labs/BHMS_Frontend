import {
  projectRoomNumbers,
  roomFieldErrors,
} from '@/features/properties/rooms/lib/room-validation';

test('valid numeric projections preserve Int64 and normalize payload equivalence', () => {
  const value = {
    area: '20.00',
    capacity: '2',
    currentRentalAmount: '9223372036854775807',
  };
  expect(
    projectRoomNumbers({
      area: '20.0 ',
      capacity: '02',
      currentRentalAmount: '9223372036854775807 ',
    }),
  ).toEqual(projectRoomNumbers(value));
  expect(projectRoomNumbers(value).currentRentalAmount).toBe(
    '9223372036854775807',
  );
  expect(projectRoomNumbers({ ...value, area: '20.10' }).area).toBe('20.1');
});

test.each([
  {
    area: 'invalid',
    capacity: '0',
    currentRentalAmount: '9223372036854775808',
  },
  { area: '20.001', capacity: '2.5', currentRentalAmount: 'NaN' },
])(
  'invalid numeric text remains intact and cannot become a clean valid draft',
  (value) => {
    expect(projectRoomNumbers(value)).toEqual(value);
  },
);

test('backend pair validation maps to an actionable Floor error', () => {
  expect(
    roomFieldErrors({
      FloorId: ['Select both a Building and Floor, or neither.'],
    }),
  ).toEqual({ floorId: 'Chọn đầy đủ tòa nhà và tầng, hoặc để trống cả hai.' });
});

test('backend independent filter conflict keeps its filter identity', () => {
  expect(
    roomFieldErrors({
      IndependentOnly: [
        'Independent Rooms cannot be filtered by Building or Floor.',
      ],
    }),
  ).toEqual({
    independentOnly: 'Không thể lọc phòng độc lập cùng tòa nhà hoặc tầng.',
  });
});

test('empty-ID errors keep their corresponding field instead of becoming pair errors', () => {
  expect(
    roomFieldErrors({
      BuildingId: ['must not be empty'],
      FloorId: ['must not be empty'],
    }),
  ).toEqual({
    buildingId: 'Tòa nhà là bắt buộc.',
    floorId: 'Tầng là bắt buộc.',
  });
});
